terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket = "your-terraform-state-bucket"
    key    = "prod/terraform.tfstate"
    region = "us-east-1"
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "cluster_name" {
  type    = string
  default = "microservices-prod"
}

locals {
  environment   = "prod"
  service_names = ["user-service", "order-service", "notification-service"]
}

module "vpc" {
  source       = "../../modules/vpc"
  cluster_name = var.cluster_name
  environment  = local.environment
}

module "ecr" {
  source        = "../../modules/ecr"
  service_names = local.service_names
  environment   = local.environment
}

module "eks" {
  source              = "../../modules/eks"
  cluster_name        = var.cluster_name
  environment         = local.environment
  vpc_id              = module.vpc.vpc_id
  subnet_ids          = module.vpc.private_subnet_ids
  node_instance_types = ["t3.medium"]
  node_desired_size   = 3
  node_min_size       = 2
  node_max_size       = 6
}

output "cluster_endpoint" {
  value = module.eks.cluster_endpoint
}

output "ecr_urls" {
  value = module.ecr.repository_urls
}
