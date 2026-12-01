variable "region" {
  description = "AWS region (the account's org policy only allows us-east-2)"
  type        = string
  default     = "us-east-2"
}

variable "instance_type" {
  # Account is on the AWS Free plan: only free-tier-eligible types can launch.
  # m7i-flex.large (8 GB, x86_64) is eligible and fits MySQL x2 + k3s.
  description = "EC2 size; needs ~4 GB RAM for MySQL x2 + k3s"
  type        = string
  default     = "m7i-flex.large"
}
