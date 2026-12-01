# MySQL with the schema baked in, so no bind mount is needed
# (works the same in Jenkins, on the server, and in Kubernetes).
FROM mysql:8
COPY init/ /docker-entrypoint-initdb.d/
