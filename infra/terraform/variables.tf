variable "region" {
  description = "AWS region (the account's org policy only allows us-east-2)"
  type        = string
  default     = "us-east-2"
}

variable "instance_type" {
  description = "EC2 size; needs ~4 GB RAM for MySQL x2 + k3s"
  type        = string
  default     = "t3.medium"
}
