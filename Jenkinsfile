// Wardrobe.io CI/CD pipeline
pipeline {
    agent any

    triggers {
        githubPush() // GitHub webhook -> builds on every push to main
    }

    options {
        timestamps()
        ansiColor('xterm')
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 60, unit: 'MINUTES')
    }

    environment {
        IMAGE_TAG       = "${env.BUILD_NUMBER}"
        CI_PROJECT      = 'wardrobe-ci'
        TF_DIR          = 'infra/terraform'
        TF_STATE        = '/var/jenkins_home/tfstate/wardrobe.tfstate'
        ANSIBLE_CONFIG  = "${env.WORKSPACE}/infra/ansible/ansible.cfg"
        ANSIBLE_FORCE_COLOR = 'true'
    }

    stages {
        stage('1. GitHub Webhook Trigger') {
            steps {
                // The SCM checkout already happened; show what triggered the build.
                echo "Triggered by: ${currentBuild.getBuildCauses().collect { it.shortDescription }.join(', ')}"
                sh '''
                    echo "Branch: ${GIT_BRANCH}"
                    git log -1 --pretty=format:'Commit %h by %an: %s%n'
                '''
            }
        }

        stage('2. Build') {
            parallel {
                stage('Backend') {
                    steps {
                        dir('backend') {
                            sh 'npm ci && npm run build'
                        }
                    }
                }
                stage('Frontend') {
                    steps {
                        dir('frontend') {
                            sh 'npm ci && npm run build'
                        }
                    }
                }
            }
        }

        stage('3. Automated Tests (Selenium)') {
            steps {
                withCredentials([
                    file(credentialsId: 'wardrobe-backend-env', variable: 'BACKEND_ENV'),
                    file(credentialsId: 'wardrobe-db-env', variable: 'DB_ENV'),
                ]) {
                    sh '''
                        cp "$BACKEND_ENV" backend/.env
                        cp "$DB_ENV" database/.env

                        # Start the full app stack (db + backend + nginx frontend)
                        docker compose -p "$CI_PROJECT" down -v --remove-orphans || true
                        docker compose -p "$CI_PROJECT" up -d --build

                        # Put this Jenkins container on the app's network so the browser can reach it
                        docker network connect "${CI_PROJECT}_default" jenkins 2>/dev/null || true

                        echo "Waiting for the app to come up..."
                        for i in $(seq 1 60); do
                            code=$(curl -s -o /dev/null -w '%{http_code}' http://frontend/api/auth/me || true)
                            [ "$code" = "401" ] && break
                            sleep 5
                        done
                        [ "$code" = "401" ] || { docker compose -p "$CI_PROJECT" logs --tail=80; exit 1; }
                        echo "App is up."

                        python3 -m venv .venv
                        . .venv/bin/activate
                        pip install -q -r tests/requirements.txt

                        cd tests
                        BASE_URL=http://frontend API_URL=http://frontend/api \
                        pytest --headless --base-url http://frontend \
                               --junitxml=report.xml --html=report.html --self-contained-html
                    '''
                }
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: 'tests/report.xml'
                    publishHTML(target: [reportDir: 'tests', reportFiles: 'report.html',
                                         reportName: 'Selenium Report', allowMissing: true,
                                         keepAll: true, alwaysLinkToLastBuild: true])
                    sh '''
                        docker network disconnect "${CI_PROJECT}_default" jenkins 2>/dev/null || true
                        docker compose -p "$CI_PROJECT" down -v --remove-orphans || true
                        rm -f backend/.env database/.env
                    '''
                }
            }
        }

        stage('4. Docker Build & Push') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub',
                        usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN')]) {
                    sh '''
                        echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USER" --password-stdin

                        # Server is x86_64 (EC2), so build linux/amd64 regardless of this machine
                        for pair in backend:backend frontend:frontend db:database; do
                            name=${pair%%:*}; context=${pair#*:}
                            image="$DOCKERHUB_USER/wardrobe-$name"
                            echo "=== Building and pushing $image:$IMAGE_TAG"
                            docker buildx build --platform linux/amd64 \
                                -t "$image:$IMAGE_TAG" -t "$image:latest" \
                                --push "$context"
                        done
                        docker logout
                    '''
                }
            }
        }

        stage('5. Server Deployment (Terraform)') {
            steps {
                withCredentials([file(credentialsId: 'aws-credentials', variable: 'AWS_SHARED_CREDENTIALS_FILE')]) {
                    dir("${TF_DIR}") {
                        sh '''
                            mkdir -p "$(dirname "$TF_STATE")"
                            terraform init -input=false -backend-config="path=$TF_STATE"
                            terraform apply -auto-approve -input=false
                            terraform output
                        '''
                    }
                }
                script {
                    env.SERVER_IP = sh(script: "terraform -chdir=${TF_DIR} output -raw public_ip",
                                       returnStdout: true).trim()
                }
                echo "Server IP: ${env.SERVER_IP}"
            }
        }

        stage('6. Server Configuration (Ansible)') {
            steps {
                dir('infra/ansible') {
                    sh '''
                        printf '[app]\\n%s ansible_user=ubuntu ansible_ssh_private_key_file=%s\\n' \
                            "$SERVER_IP" "$WORKSPACE/$TF_DIR/wardrobe-key.pem" > inventory.ini
                        cat inventory.ini
                        ansible all -m ping || true   # first boot may still be starting; playbook waits
                        ansible-playbook configure.yml
                    '''
                }
            }
        }

        stage('7. Container Execution') {
            steps {
                withCredentials([
                    usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN'),
                    file(credentialsId: 'wardrobe-backend-env', variable: 'BACKEND_ENV'),
                    file(credentialsId: 'wardrobe-db-env', variable: 'DB_ENV'),
                ]) {
                    dir('infra/ansible') {
                        sh '''
                            ansible-playbook run-container.yml \
                                -e dockerhub_user="$DOCKERHUB_USER" -e image_tag="$IMAGE_TAG" \
                                -e backend_env_file="$BACKEND_ENV" -e db_env_file="$DB_ENV"
                        '''
                    }
                }
                sh '''
                    echo "=== App (Docker) at http://$SERVER_IP"
                    curl -fsS -o /dev/null -w 'frontend: HTTP %{http_code}\\n' "http://$SERVER_IP/"
                    curl -sS -o /dev/null -w 'api:      HTTP %{http_code} (401 = up, not logged in)\\n' "http://$SERVER_IP/api/auth/me"
                '''
            }
        }

        stage('8. Container Orchestration (Kubernetes)') {
            steps {
                withCredentials([
                    usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN'),
                    file(credentialsId: 'wardrobe-backend-env', variable: 'BACKEND_ENV'),
                    file(credentialsId: 'wardrobe-db-env', variable: 'DB_ENV'),
                ]) {
                    dir('infra/ansible') {
                        sh '''
                            ansible-playbook k8s-deploy.yml \
                                -e dockerhub_user="$DOCKERHUB_USER" -e image_tag="$IMAGE_TAG" \
                                -e backend_env_file="$BACKEND_ENV" -e db_env_file="$DB_ENV"
                        '''
                    }
                }
                sh '''
                    echo "=== App (Kubernetes) at http://$SERVER_IP:30080"
                    curl -fsS -o /dev/null -w 'frontend: HTTP %{http_code}\\n' "http://$SERVER_IP:30080/"
                    curl -sS -o /dev/null -w 'api:      HTTP %{http_code} (401 = up, not logged in)\\n' "http://$SERVER_IP:30080/api/auth/me"
                '''
            }
        }
    }

    post {
        success {
            echo "Deployed build ${env.IMAGE_TAG}: Docker -> http://${env.SERVER_IP}   Kubernetes -> http://${env.SERVER_IP}:30080"
        }
        always {
            sh 'rm -f infra/ansible/inventory.ini || true'
        }
    }
}
