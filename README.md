# GitHub Copilot CLI Action

A reusable GitHub Action that enables you to use GitHub Copilot for various tasks in your workflows. This action provides flexible prompt handling, model selection, output format validation, and seamless integration with GitHub resources via the MCP server.

## Features

- **Flexible Prompts**: Specify prompts as inline text or from files with full GitHub Actions expression interpolation support
- **Model Selection**: Choose specific Copilot models for your tasks
- **Structured Output**: Use output-schema to specify exact JSON/YAML/Markdown structure for reliable, parseable responses
- **Output Format Validation**: Validate responses in JSON, YAML, Markdown, or plain text with automatic syntax checking
- **CLI Version Management**: Install and use specific versions of the Copilot CLI
- **Token Validation**: Verify GitHub token validity and Copilot access before execution
- **GitHub MCP Integration**: Access GitHub resources (repos, issues, PRs, etc.) using the remote GitHub MCP server
- **Output Persistence**: Save responses to files for downstream workflow steps

## Usage

### Basic Example

```yaml
- name: Ask Copilot
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Explain what this repository does in 3 sentences"
    output-format: text
```

### Using a Prompt File

```yaml
- name: Generate Documentation
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt-file: .github/prompts/generate-docs.txt
    output-format: markdown
    output-file: docs/generated.md
```

### With Model Selection and Structured JSON Output

```yaml
- name: Analyze Issue
  uses: mvkaran/copilot-cli@v1
  id: analyze
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze this issue and suggest labels and priority"
    model: gpt-4
    output-format: json
    output-schema: |
      {
        "labels": ["array of suggested labels"],
        "priority": "high|medium|low",
        "reasoning": "explanation for suggestions"
      }

- name: Process Results
  if: steps.analyze.outputs.validation-status == 'valid'
  run: |
    echo '${{ steps.analyze.outputs.response }}' | jq '.labels[]'
```

### With Output Schema for Structured Data

The `output-schema` parameter ensures Copilot returns data in your exact required structure:

```yaml
- name: Triage Issue
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: |
      Analyze issue #${{ github.event.issue.number }}
      Title: ${{ github.event.issue.title }}
    output-format: json
    output-schema: |
      {
        "type": "bug|feature|documentation|question",
        "severity": "critical|high|medium|low",
        "affected_areas": ["string array"],
        "needs_more_info": boolean
      }
```

### With Interpolated Variables

```yaml
- name: Review Pull Request
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: |
      Review PR #${{ github.event.pull_request.number }} 
      Title: ${{ github.event.pull_request.title }}
      Author: ${{ github.event.pull_request.user.login }}
      
      Please provide a code review in markdown format.
    output-format: markdown
    output-file: review.md
```

### With Custom System Prompt

```yaml
- name: Generate Code
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Create a TypeScript function to validate email addresses"
    system-prompt: |
      You are a senior TypeScript developer.
      Follow these conventions:
      - Use strict type checking
      - Include JSDoc comments
      - Follow functional programming patterns
    output-format: text
```

### Complete Workflow Example

```yaml
name: AI Code Review
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  ai-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Get PR Diff
        id: diff
        run: |
          git diff origin/${{ github.base_ref }}...HEAD > pr-diff.txt
      
      - name: AI Review
        uses: mvkaran/copilot-cli@v1
        id: review
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          prompt-file: .github/prompts/review-template.txt
          output-format: markdown
          output-file: review.md
          cli-version: latest
      
      - name: Post Review Comment
        if: steps.review.outputs.validation-status == 'valid'
        uses: actions/github-script@v7
        with:
          script: |
            const fs = require('fs');
            const review = fs.readFileSync('review.md', 'utf8');
            await github.rest.issues.createComment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              body: review
            });
```

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `github-token` | Yes | - | GitHub token for accessing Copilot API and GitHub resources. Use `${{ secrets.GITHUB_TOKEN }}` or a PAT with Copilot access |
| `prompt` | No* | - | The prompt text to send to Copilot. Supports GitHub Actions expressions like `${{ }}` |
| `prompt-file` | No* | - | Path to a file containing the prompt. Content will be interpolated before sending |
| `model` | No | (default) | The Copilot model to use (e.g., `gpt-4`, `gpt-3.5-turbo`) |
| `output-format` | No | `text` | Expected output format: `text`, `json`, `yaml`, or `markdown` |
| `output-schema` | No | - | Schema or structure specification for the output. For JSON, provide the expected JSON structure. For YAML, provide the expected YAML structure. This will be included in the prompt to guide Copilot and ensure structured responses |
| `output-file` | No | - | Path to save the Copilot response to a file |
| `cli-version` | No | `latest` | Version of the Copilot CLI to install (e.g., `1.0.0`, `latest`) |
| `system-prompt` | No | - | Additional system prompt to provide context. Combined with default system prompt |

\* Either `prompt` or `prompt-file` must be provided (but not both)

## Outputs

| Output | Description |
|--------|-------------|
| `response` | The complete response from Copilot |
| `validation-status` | Status of output format validation: `valid`, `invalid`, or `error` |
| `validation-errors` | Any validation errors encountered during format validation |

## Output Format and Schema

The action validates responses based on the specified `output-format`:

- **json**: Validates JSON syntax using `JSON.parse()`
- **yaml**: Validates YAML syntax using `js-yaml`
- **markdown**: Basic validation (non-empty content)
- **text**: No validation (always valid)

### Using Output Schema for Structured Data

The `output-schema` parameter is crucial for getting reliable, structured responses. When specified, the schema is included in the system prompt to guide Copilot:

```yaml
output-format: json
output-schema: |
  {
    "field1": "description of field1",
    "field2": ["array of items"],
    "nested": {
      "subfield": "value"
    }
  }
```

**Benefits:**
- Ensures consistent response structure
- Makes parsing more reliable
- Reduces validation errors
- Documents expected output format

**Examples:**

For JSON:
```yaml
output-schema: |
  {
    "labels": ["bug", "feature"],
    "priority": "high|medium|low",
    "reasoning": "string explanation"
  }
```

For YAML:
```yaml
output-schema: |
  metadata:
    version: "1.0"
    type: "analysis"
  results:
    - item: "string"
      score: 0-100
```

For Markdown:
```yaml
output-schema: |
  # Title
  
  ## Section 1
  Content here
  
  ## Section 2
  Content here
```

If validation fails, the action:
1. Sets `validation-status` to `invalid`
2. Sets `validation-errors` with error details
3. Still outputs the response (allows manual handling)
4. Logs a warning but doesn't fail the workflow

## System Prompt

The action automatically builds a system prompt that includes:
- Information about the GitHub Actions environment
- Instructions for the specified output format
- Any additional context from `system-prompt` input

This ensures Copilot understands it's running in an automated workflow and should follow the specified format.

## GitHub MCP Server Integration

This action automatically configures the GitHub MCP (Model Context Protocol) server using your provided token. This enables Copilot to:

- Access repository information
- Read files and code
- Query issues and pull requests
- Review code changes
- Access GitHub Actions context
- And more!

The MCP server is configured automatically - you don't need any additional setup.

## Requirements

- GitHub Actions runner with Node.js 20+
- A GitHub token with Copilot access
- The token must have appropriate permissions for any GitHub resources you want to access

## Security Considerations

- Never commit tokens to your repository
- Use `secrets.GITHUB_TOKEN` or store PATs in GitHub Secrets
- The action validates tokens before making API calls
- All communication with Copilot uses GitHub's secure infrastructure

## Examples by Use Case

### 1. Issue Triage and Labeling

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze this issue and suggest appropriate labels and priority"
    output-format: json
    output-schema: |
      {
        "labels": ["array of label names"],
        "priority": "high|medium|low",
        "reasoning": "brief explanation"
      }
```

### 2. Issue Discussion Summarizer

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Summarize this lengthy issue discussion into a TLDR"
    output-format: markdown
    output-schema: |
      # TLDR
      
      ## Overview
      [summary]
      
      ## Key Points
      - [point 1]
      
      ## Next Steps
      - [action 1]
```

### 3. CODEOWNERS Suggester

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze new files in this PR and suggest CODEOWNERS entries"
    output-format: json
    output-schema: |
      {
        "suggestions": [
          {
            "pattern": "path/*",
            "owners": ["@username"],
            "reasoning": "why"
          }
        ]
      }
```

### 4. PR Dependency Analyzer

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Identify dependencies and conflicts for this PR"
    output-format: json
    output-schema: |
      {
        "depends_on": [{"type": "issue|pr", "number": 123}],
        "conflicts_with": [{"pr_number": 456, "severity": "high"}],
        "merge_risk": "low|medium|high"
      }
```

### 5. Release Notes Generator

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Generate release notes from the commits since the last release"
    output-format: markdown
    output-file: RELEASE_NOTES.md
```

### 4. Configuration File Generator

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Create a GitHub Actions workflow for CI/CD with tests and deployment"
    output-format: yaml
    output-file: .github/workflows/ci.yml
```

## Troubleshooting

### Token Validation Fails

Ensure your token has Copilot access. The `GITHUB_TOKEN` provided by GitHub Actions may not have Copilot access by default. Use a Personal Access Token (PAT) with Copilot permissions.

### Output Validation Fails

Check that your prompt clearly specifies the expected format. Use the `system-prompt` input to provide additional formatting instructions.

### CLI Installation Issues

Specify a specific `cli-version` instead of `latest` if you encounter installation problems.

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## Support

For issues and questions:
- Open an issue in this repository
- Check GitHub Copilot documentation: https://docs.github.com/copilot
- Check Copilot SDK documentation: https://github.com/github/copilot-sdk