# GitHub Copilot CLI Action - Examples

This directory contains example workflows demonstrating various use cases for the GitHub Copilot CLI Action.

## Available Examples

### 1. AI Code Review (`code-review.yml`)

Automatically reviews pull requests using AI and posts comprehensive feedback as a comment.

**Features:**
- Triggers on PR open/sync/reopen
- Analyzes code changes
- Posts structured review with bugs, security, and best practices
- Uses GPT-4 for higher quality reviews

**Setup:**
1. Create a secret `COPILOT_TOKEN` with a GitHub token that has Copilot access
2. Add the workflow to `.github/workflows/code-review.yml`

### 2. Release Notes Generator (`release-notes.yml`)

Automatically generates professional release notes when you create a new tag.

**Features:**
- Triggers on version tags (v*)
- Analyzes commits since last release
- Creates structured release notes with What's New, Improvements, Bug Fixes
- Creates GitHub release automatically

**Usage:**
```bash
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin v1.0.0
```

### 3. Test Case Generator (`test-generation.yml`)

Suggests comprehensive test cases for modified code files.

**Features:**
- Triggers when source files change in PRs
- Generates unit, integration, and edge case tests
- Prioritizes test cases (high/medium/low)
- Returns structured JSON with test suggestions
- Posts formatted comment with test recommendations

**Ideal for:**
- Ensuring test coverage
- Catching edge cases
- Team collaboration on testing strategy

### 4. Documentation Generator (`documentation-generator.yml`)

Automatically generates and updates project documentation.

**Features:**
- Generates API documentation from source code
- Creates architecture diagrams using Mermaid
- Generates CONTRIBUTING.md guide
- Auto-commits documentation changes

**Components:**
- API.md - Complete API reference
- ARCHITECTURE.md - High-level architecture with diagrams
- CONTRIBUTING.md - Contributor guidelines

## Using These Examples

### Basic Setup

1. **Copy the workflow file** to your repository's `.github/workflows/` directory
2. **Create secrets** (if needed):
   ```
   Settings → Secrets and variables → Actions → New repository secret
   ```
   - `COPILOT_TOKEN`: GitHub PAT with Copilot access

3. **Adjust permissions** in your repository settings:
   ```
   Settings → Actions → General → Workflow permissions
   ```
   - Enable "Read and write permissions" if workflows need to commit/create releases

### Customization Tips

#### Adjust Prompts

Customize the `prompt` input to match your needs:

```yaml
prompt: |
  Review this code focusing on:
  - Security vulnerabilities
  - Performance bottlenecks
  - Database query optimization
  - Error handling
```

#### Change Output Format

Switch between formats based on your needs:

```yaml
output-format: json    # For structured data processing
output-format: yaml    # For configuration files
output-format: markdown # For documentation
output-format: text    # For simple text responses
```

#### Use Different Models

Select the appropriate model for your task:

```yaml
model: gpt-4           # Higher quality, better reasoning
model: gpt-3.5-turbo   # Faster, good for simple tasks
```

#### Add System Prompts

Provide additional context and constraints:

```yaml
system-prompt: |
  You are a senior security engineer.
  Focus on:
  - OWASP Top 10 vulnerabilities
  - SQL injection risks
  - XSS vulnerabilities
  - Authentication/authorization issues
```

## Common Patterns

### Pattern 1: Multi-Step Analysis

```yaml
- name: Analyze complexity
  id: complexity
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze code complexity and return JSON"
    output-format: json

- name: Generate report
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: |
      Based on this complexity analysis:
      ${{ steps.complexity.outputs.response }}
      
      Generate a detailed report with recommendations.
    output-format: markdown
```

### Pattern 2: Conditional Execution

```yaml
- name: Check if review needed
  id: check
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze if this PR needs manual review. Return JSON: {needsReview: boolean, reason: string}"
    output-format: json

- name: Request review
  if: fromJSON(steps.check.outputs.response).needsReview == true
  run: |
    # Request manual review
```

### Pattern 3: Error Handling

```yaml
- name: AI Analysis
  id: analysis
  uses: mvkaran/copilot-cli@v1
  continue-on-error: true
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze code"
    output-format: json

- name: Handle errors
  if: steps.analysis.outputs.validation-status != 'valid'
  run: |
    echo "Validation failed: ${{ steps.analysis.outputs.validation-errors }}"
    echo "Raw response: ${{ steps.analysis.outputs.response }}"
    # Fallback logic here
```

## Best Practices

1. **Use Specific Prompts**: Be clear and detailed about what you want
   - ❌ "Review this code"
   - ✅ "Review this code for security issues, focusing on SQL injection and XSS vulnerabilities"

2. **Validate Outputs**: Always check `validation-status` before using the response
   ```yaml
   if: steps.ai.outputs.validation-status == 'valid'
   ```

3. **Handle Failures Gracefully**: Use `continue-on-error` for non-critical steps
   ```yaml
   continue-on-error: true
   ```

4. **Use Appropriate Models**: 
   - GPT-4 for complex analysis, architecture, security
   - GPT-3.5-turbo for simple tasks, formatting, summaries

5. **Store Prompts in Files**: For complex prompts, use `prompt-file` instead of inline
   ```yaml
   prompt-file: .github/prompts/security-review.txt
   ```

6. **Add System Context**: Use `system-prompt` for domain-specific knowledge
   ```yaml
   system-prompt: |
     You are an expert in TypeScript and React.
     Follow Airbnb style guide.
     Focus on performance and accessibility.
   ```

## Troubleshooting

### Issue: Token doesn't have Copilot access

**Solution**: Use a PAT with Copilot access instead of `secrets.GITHUB_TOKEN`

```yaml
github-token: ${{ secrets.COPILOT_TOKEN }}
```

### Issue: Validation fails for JSON output

**Solution**: Be more explicit in your prompt about the JSON structure

```yaml
prompt: |
  Return ONLY valid JSON, no other text.
  Structure:
  {
    "summary": "...",
    "items": []
  }
```

### Issue: Response is too long or times out

**Solution**: Break into smaller, focused prompts or increase specificity

```yaml
prompt: "Summarize the main security issue in 3 bullet points"
```

## Contributing

Have a great example? Submit a PR with:
1. The workflow file in this directory
2. Documentation in this README
3. Test that it works in a real repository

## License

MIT - Feel free to use and modify these examples for your projects.
