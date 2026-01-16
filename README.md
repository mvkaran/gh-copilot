# GitHub Copilot CLI Action

A reusable GitHub Action that enables you to use GitHub Copilot for various tasks in your workflows. This action provides flexible prompt handling, model selection, output format validation, and seamless integration with GitHub resources via the MCP server.

## Features

- **Flexible Prompts**: Specify prompts as inline text or from files with full GitHub Actions expression interpolation support
- **Model Selection**: Choose specific Copilot models for your tasks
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

### With Model Selection and JSON Output

```yaml
- name: Analyze Code
  uses: mvkaran/copilot-cli@v1
  id: analyze
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Analyze the code changes in this PR and provide a JSON report with keys: summary, issues, recommendations"
    model: gpt-4
    output-format: json

- name: Process Results
  run: |
    echo "Analysis: ${{ steps.analyze.outputs.response }}"
    echo "Validation: ${{ steps.analyze.outputs.validation-status }}"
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

## Output Format Validation

The action validates responses based on the specified `output-format`:

- **json**: Validates JSON syntax using `JSON.parse()`
- **yaml**: Validates YAML syntax using `js-yaml`
- **markdown**: Basic validation (non-empty content)
- **text**: No validation (always valid)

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

### 1. Code Review Assistant

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Review the changes in this PR and identify potential bugs or improvements"
    output-format: markdown
```

### 2. Test Case Generator

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Generate unit tests for the modified files in JSON format with structure: {file: string, tests: string[]}"
    output-format: json
```

### 3. Release Notes Generator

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