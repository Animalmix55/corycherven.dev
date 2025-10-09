// Secrets Manager for storing sensitive data

resource "aws_secretsmanager_secret" "joey_secret" {
  name = "joey_pull_lambda_secret"
}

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

// Lambda function definition

data "archive_file" "lambda_zip" {
  type        = "zip"
  source_dir  = "${path.module}/dist"
  output_path = "${path.module}/dist.zip"
}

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

resource "aws_lambda_function" "joey_pull" {
  function_name = "JoeyPullLambdaFunction"
  handler       = "index.handler"
  runtime       = "nodejs20.x"
  role          = aws_iam_role.lambda_exec.arn
  filename      = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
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

resource "aws_cloudwatch_event_rule" "every_day" {
  name                = "JoeyPullLambdaSchedule"
  schedule_expression = "rate(1 day)"
}

resource "aws_cloudwatch_event_target" "lambda_target" {
  rule      = aws_cloudwatch_event_rule.every_day.name
  target_id = "JoeyPullLambdaTarget"
  arn       = aws_lambda_function.joey_pull.arn
}

resource "aws_lambda_permission" "allow_events" {
  statement_id  = "AllowExecutionFromCloudWatch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.joey_pull.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.every_day.arn
}

// attach necessary policies to the Lambda execution role

resource "aws_iam_role_policy_attachment" "lambda_basic" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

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