#region Providers
provider "aws" {
  region = "us-east-1"
  alias  = "us_east_1"
}
#endregion

#region Secrets Manager

// Secrets Manager for storing sensitive data
resource "aws_secretsmanager_secret" "joey_secret" {
  name = "joey_pull_lambda_secret"
}

#endregion

#region DynamoDB Table

// DynamoDB Table for the Lambda function
resource "aws_dynamodb_table" "token_incubation" {
  name         = "TokenIncubation"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tokenId"

  attribute {
    name = "tokenId"
    type = "N"
  }
}

#endregion

#region puller lambda function definition

// create a zip archive of the Lambda function code
data "archive_file" "puller_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.module}/dist/puller"
  output_path = "${path.module}/dist/zipped/puller.zip"
}

// IAM role for the Lambda function
resource "aws_iam_role" "lambda_exec" {
  name = "joey_pull_lambda_exec"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "lambda.amazonaws.com"
      }
    }]
  })
}

// Lambda function definition
resource "aws_lambda_function" "joey_pull" {
  function_name = "JoeyPullLambdaFunction"
  handler       = "Puller.handler"
  runtime       = "nodejs20.x"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.puller_lambda_zip.output_path
  source_code_hash = data.archive_file.puller_lambda_zip.output_base64sha256
  memory_size   = 256
  timeout       = 180 # 3 minutes
  environment {
    variables = {
      SecretArn = aws_secretsmanager_secret.joey_secret.arn,
      TokenIncubationTable = aws_dynamodb_table.token_incubation.name,
      InfuraNetwork = "matic",
      BlockLookback = "45000", # Approx 1 day of blocks on Polygon
      JoeyTokenAddress = "0xb6fd6ba3fc87816e1a5450a02f69577dfa46a475",
      JoeyIncubatorAddress = "0xaa14D7ECcEA8f671f48E2856707B689795EF40c0",
      InfuraReferrer = "https://corycherven.com"
    }
  }
}

// CloudWatch Event Rule to trigger the Lambda function daily
resource "aws_cloudwatch_event_rule" "every_day" {
  name                = "JoeyPullLambdaSchedule"
  schedule_expression = "rate(1 day)"
}

// CloudWatch Event Target to link the rule to the Lambda function
resource "aws_cloudwatch_event_target" "lambda_target" {
  rule      = aws_cloudwatch_event_rule.every_day.name
  target_id = "JoeyPullLambdaTarget"
  arn       = aws_lambda_function.joey_pull.arn
}

// Permission for CloudWatch Events to invoke the Lambda function
resource "aws_lambda_permission" "allow_events" {
  statement_id  = "AllowExecutionFromCloudWatch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.joey_pull.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.every_day.arn
}

// Attach Basic Execution Role to the Lambda execution role
resource "aws_iam_role_policy_attachment" "lambda_basic" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

// Policy for DynamoDB access
resource "aws_iam_policy" "lambda_dynamodb_access" {
  name        = "joey_pull_lambda_dynamodb_access"
  description = "Allow Lambda to read/write TokenIncubation table"
  policy      = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:Scan"
      ]
      Resource = aws_dynamodb_table.token_incubation.arn
    }]
  })
}

// Attach the DynamoDB access policy to the Lambda execution role
resource "aws_iam_role_policy_attachment" "lambda_dynamodb_access_attach" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = aws_iam_policy.lambda_dynamodb_access.arn
}

resource "aws_iam_policy" "lambda_secret_access" {
  name        = "joey_pull_lambda_secret_access"
  description = "Allow Lambda to read Joey secret"
  policy      = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "secretsmanager:GetSecretValue"
      ]
      Resource = aws_secretsmanager_secret.joey_secret.arn
    }]
  })
}

resource "aws_iam_role_policy_attachment" "lambda_secret_access_attach" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = aws_iam_policy.lambda_secret_access.arn
}

#endregion

#region S3 Bucket for Rootroop

// S3 Bucket for storing metadata files
resource "aws_s3_bucket" "rootroop_bucket" {
  bucket = "rootroop-corycherven"
}

resource "aws_s3_bucket_public_access_block" "rootroop_bucket_pab" {
  bucket = aws_s3_bucket.rootroop_bucket.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

#endregion

#region metadata fetcher lambda function definition

// create a zip archive of the Lambda function code
data "archive_file" "fetcher_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.module}/dist/fetcher"
  output_path = "${path.module}/dist/zipped/fetcher.zip"
}

// IAM role for the metadata fetcher Lambda function
resource "aws_iam_role" "joeymetadatafetcher_role" {
  name = "joeymetadatafetcher_role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect = "Allow",
      Principal = { Service = "lambda.amazonaws.com" },
      Action = "sts:AssumeRole"
    }]
  })
}

// Metadata fetcher Lambda function definition
resource "aws_lambda_function" "joeymetadatafetcherlambda" {
  function_name = "joeymetadatafetcherlambda"
  filename      = data.archive_file.fetcher_lambda_zip.output_path
  source_code_hash = data.archive_file.fetcher_lambda_zip.output_base64sha256
  handler       = "Fetcher.handler"
  runtime       = "nodejs20.x"
  memory_size   = 256
  timeout       = 15
  role          = aws_iam_role.joeymetadatafetcher_role.arn
  environment {
    variables = {
      TokenIncubationTable = aws_dynamodb_table.token_incubation.name
      RootroopS3Bucket     = aws_s3_bucket.rootroop_bucket.id
    }
  }
}

// Create IAM policy for S3 read access
resource "aws_iam_policy" "joeymetadatafetcher_s3_readonly" {
  name        = "joeymetadatafetcher_s3_readonly"
  description = "Allow Lambda to read from rootroop S3 bucket"
  policy      = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect = "Allow",
      Action = [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      Resource = [
        aws_s3_bucket.rootroop_bucket.arn,
        "${aws_s3_bucket.rootroop_bucket.arn}/*"
      ]
    }]
  })
}

// Create IAM policy for DynamoDB read access
resource "aws_iam_policy" "joeymetadatafetcher_dynamodb_readonly" {
  name        = "joeymetadatafetcher_dynamodb_readonly"
  description = "Allow Lambda to read from TokenIncubation DynamoDB table"
  policy      = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect = "Allow",
      Action = [
        "dynamodb:GetItem",
        "dynamodb:Query"
      ],
      Resource = aws_dynamodb_table.token_incubation.arn
    }]
  })
}

// Attach Basic Execution Role to the metadata fetcher Lambda execution role
resource "aws_iam_role_policy_attachment" "joeymetadatafetcher_basic" {
  role       = aws_iam_role.joeymetadatafetcher_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

// Attach DynamoDB read policy to the metadata fetcher Lambda execution role
resource "aws_iam_role_policy_attachment" "joeymetadatafetcher_dynamodb_readonly_attach" {
  role       = aws_iam_role.joeymetadatafetcher_role.name
  policy_arn = aws_iam_policy.joeymetadatafetcher_dynamodb_readonly.arn
}

// Attach S3 read policy to the metadata fetcher Lambda execution role
resource "aws_iam_role_policy_attachment" "joeymetadatafetcher_s3_readonly_attach" {
  role       = aws_iam_role.joeymetadatafetcher_role.name
  policy_arn = aws_iam_policy.joeymetadatafetcher_s3_readonly.arn
}

// Create the API Gateway [rootroop.corycherven.dev]
resource "aws_api_gateway_rest_api" "rootroop_gateway" {
  name        = "rootroop-gateway"
  description = "API Gateway for rootroop.corycherven.dev"
}

resource "aws_api_gateway_resource" "metadata_resource" {
  rest_api_id = aws_api_gateway_rest_api.rootroop_gateway.id
  parent_id   = aws_api_gateway_rest_api.rootroop_gateway.root_resource_id
  path_part   = "joeymob"
}

resource "aws_api_gateway_resource" "metadata_subresource" {
  rest_api_id = aws_api_gateway_rest_api.rootroop_gateway.id
  parent_id   = aws_api_gateway_resource.metadata_resource.id
  path_part   = "metadata"
}

resource "aws_api_gateway_resource" "tokenid_resource" {
  rest_api_id = aws_api_gateway_rest_api.rootroop_gateway.id
  parent_id   = aws_api_gateway_resource.metadata_subresource.id
  path_part   = "{tokenId}"
}

resource "aws_api_gateway_method" "get_metadata" {
  rest_api_id   = aws_api_gateway_rest_api.rootroop_gateway.id
  resource_id   = aws_api_gateway_resource.tokenid_resource.id
  http_method   = "GET"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "lambda_metadata_integration" {
  rest_api_id             = aws_api_gateway_rest_api.rootroop_gateway.id
  resource_id             = aws_api_gateway_resource.tokenid_resource.id
  http_method             = aws_api_gateway_method.get_metadata.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.joeymetadatafetcherlambda.invoke_arn
}

resource "aws_lambda_permission" "allow_apigw_invoke_metadata" {
  statement_id  = "AllowAPIGatewayInvokeMetadata"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.joeymetadatafetcherlambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.rootroop_gateway.execution_arn}/*/*"
}

#endregion

#region create API gateway for rootroop.corycherven.dev

resource "aws_acm_certificate" "rootroop_cert" {
  domain_name       = "rootroop.corycherven.dev"
  validation_method = "DNS"
  lifecycle {
    create_before_destroy = true
  }
  # ACM certificates in us-east-1 are required for API Gateway custom domains
  provider = aws.us_east_1
  subject_alternative_names = []
  options {
    certificate_transparency_logging_preference = "ENABLED"
  }
}

resource "aws_acm_certificate_validation" "rootroop_cert_validation" {
  certificate_arn         = aws_acm_certificate.rootroop_cert.arn
  validation_record_fqdns = [] # Add your validation FQDNs manually if needed
}

resource "aws_api_gateway_domain_name" "rootroop_domain" {
  domain_name     = "rootroop.corycherven.dev"
  certificate_arn = aws_acm_certificate.rootroop_cert.arn
  depends_on      = [aws_acm_certificate_validation.rootroop_cert_validation]
}

resource "aws_api_gateway_base_path_mapping" "rootroop_mapping" {
  domain_name = aws_api_gateway_domain_name.rootroop_domain.domain_name
  api_id      = aws_api_gateway_rest_api.rootroop_gateway.id
  stage_name  = aws_api_gateway_stage.rootroop_stage.stage_name
}

resource "aws_api_gateway_deployment" "rootroop_deployment" {
  depends_on = [aws_api_gateway_integration.lambda_metadata_integration]
  rest_api_id = aws_api_gateway_rest_api.rootroop_gateway.id
}

resource "aws_api_gateway_stage" "rootroop_stage" {
  rest_api_id   = aws_api_gateway_rest_api.rootroop_gateway.id
  deployment_id = aws_api_gateway_deployment.rootroop_deployment.id
  stage_name    = "prod"
}

#endregion