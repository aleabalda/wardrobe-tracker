output "public_ip" {
  value = aws_instance.app.public_ip
}

output "instance_id" {
  value = aws_instance.app.id
}

output "app_url_docker" {
  value = "http://${aws_instance.app.public_ip}"
}

output "app_url_kubernetes" {
  value = "http://${aws_instance.app.public_ip}:30080"
}
