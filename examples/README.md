# GitHub Copilot CLI Action - Examples

This directory contains example workflows demonstrating various GitHub workflow automation use cases for the GitHub Copilot CLI Action.

## Available Examples

### 1. AI Issue Triage (`issue-triage.yml`)

Automatically triages new issues by analyzing content and suggesting appropriate labels and priorities.

**Features:**
- Triggers when issues are opened
- Analyzes issue title, body, and context
- Suggests labels (bug, feature, documentation, etc.)
- Assigns priority levels (high/medium/low)
- Identifies if additional information is needed
- Uses structured JSON output with schema validation

**What it demonstrates:**
- Using `output-schema` to get structured JSON responses
- Label automation based on content analysis
- Multi-step workflow with parsing and action

**Setup:**
1. Create a secret `COPILOT_TOKEN` with a GitHub token that has Copilot access
2. Add the workflow to `.github/workflows/issue-triage.yml`
3. Ensure the labels referenced exist in your repository

### 2. Issue TLDR Generator (`issue-tldr.yml`)

Summarizes lengthy issue discussions into a concise TLDR that gets added to the issue body.

**Features:**
- Triggers on comment with `/generate-tldr` command (requires 10+ comments)
- Fetches all issue comments via GitHub API
- Generates comprehensive structured summary
- Updates issue body with TLDR section (preserves original content)
- Uses markdown output with specific structure schema

**What it demonstrates:**
- Using `output-schema` for markdown structure
- Processing large amounts of text (multiple comments)
- Dynamic content aggregation from GitHub API
- Updating issue bodies programmatically

**Usage:**
Comment `/generate-tldr` on any issue with more than 10 comments.

### 3. CODEOWNERS Suggester (`codeowners-suggester.yml`)

Analyzes PRs with new files/directories and suggests appropriate CODEOWNERS entries.

**Features:**
- Triggers on PR open/sync
- Identifies files not covered by existing CODEOWNERS
- Analyzes file content, paths, and patterns
- Suggests owner patterns (not individual file entries)
- Provides confidence levels and reasoning
- Uses JSON schema for structured suggestions

**What it demonstrates:**
- Complex file analysis and pattern matching
- Working with existing repository configuration files
- Providing actionable recommendations with reasoning
- Balancing granularity (patterns vs individual files)

**Ideal for:**
- Large teams with distributed ownership
- Repositories with frequent new feature areas
- Maintaining CODEOWNERS hygiene

### 4. Release Notes Generator (`release-notes.yml`)

Automatically generates professional release notes when you create a new tag.

**Features:**
- Triggers on version tags (v*)
- Analyzes commits since last release
- Creates structured release notes with What's New, Improvements, Bug Fixes
- Creates GitHub release automatically
- Uses markdown format with specific structure

**Usage:**
```bash
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin v1.0.0
```

### 5. PR Dependency Analyzer (`pr-dependency-analyzer.yml`)

Analyzes pull requests to identify dependencies, conflicts, and related work across issues and other PRs.

**Features:**
- Identifies issues that the PR resolves
- Detects conflicts with other open PRs
- Finds dependencies (issues/PRs that should be completed first)
- Identifies work that this PR blocks
- Assesses merge risk level
- Provides actionable recommendations
- Uses complex JSON schema with multiple relationship types

**What it demonstrates:**
- Cross-referencing multiple GitHub resources
- Complex relationship analysis
- Risk assessment based on multiple factors
- Structured output with confidence levels

**Ideal for:**
- Large repositories with many parallel work streams
- Teams managing complex feature dependencies
- Preventing merge conflicts early

### 6. Test Case Generator (`test-generation.yml`)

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

### 7. Documentation Generator (`documentation-generator.yml`)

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

## Key Concepts Demonstrated

### Output Schema

All new examples demonstrate the `output-schema` parameter, which allows you to specify the exact structure you want:

```yaml
output-schema: |
  {
    "field1": "string",
    "field2": ["array"],
    "nested": {
      "field3": "value"
    }
  }
```

This ensures Copilot returns data in the exact format you need, making parsing and validation reliable.

### Common Patterns

#### Pattern 1: Structured JSON Analysis

```yaml
- name: Analyze content
  id: analyze
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze this content..."
    output-format: json
    output-schema: |
      {
        "analysis": "string",
        "confidence": "high|medium|low"
      }

- name: Parse and act
  run: |
    RESULT=$(echo '${{ steps.analyze.outputs.response }}' | jq -r '.analysis')
    echo "Result: $RESULT"
```

#### Pattern 2: Markdown with Structure

```yaml
- uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Generate documentation..."
    output-format: markdown
    output-schema: |
      # Title
      
      ## Section 1
      [content]
      
      ## Section 2
      [content]
```

#### Pattern 3: Validation and Error Handling

```yaml
- name: AI Task
  id: ai
  uses: mvkaran/copilot-cli@v1
  with:
    github-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "..."
    output-format: json
    output-schema: "..."

- name: Use results
  if: steps.ai.outputs.validation-status == 'valid'
  run: |
    # Process valid output
    
- name: Handle errors
  if: steps.ai.outputs.validation-status != 'valid'
  run: |
    echo "Error: ${{ steps.ai.outputs.validation-errors }}"
```

## Customization Tips

### Adjust Output Schema

Customize the schema to match your exact needs:

```yaml
output-schema: |
  {
    "custom_field": "your structure",
    "arrays": ["item1", "item2"],
    "required_fields": {
      "nested": "data"
    }
  }
```

### Use System Prompts for Domain Expertise

```yaml
system-prompt: |
  You are an expert in [domain].
  Follow these conventions:
  - [Convention 1]
  - [Convention 2]
  Focus on [specific aspects]
```

### Combine with GitHub Actions Context

```yaml
prompt: |
  Analyze PR #${{ github.event.pull_request.number }}
  Author: ${{ github.event.pull_request.user.login }}
  Files: ${{ steps.changed.outputs.all_changed_files }}
```

## Best Practices

1. **Always specify output-schema for JSON/YAML**: Makes parsing reliable and predictable
   ```yaml
   output-format: json
   output-schema: |
     {"expected": "structure"}
   ```

2. **Validate before using**: Always check `validation-status` output
   ```yaml
   if: steps.ai.outputs.validation-status == 'valid'
   ```

3. **Provide context in prompts**: More context = better results
   - Include relevant GitHub event data
   - Reference related issues/PRs
   - Provide code samples when relevant

4. **Use appropriate models**: 
   - Default model for most tasks
   - Specify `model: gpt-4` for complex analysis

5. **Handle errors gracefully**: Always have error handling
   ```yaml
   - name: Handle errors
     if: steps.ai.outputs.validation-status != 'valid'
     run: echo "Error occurred, continuing..."
   ```

6. **Keep prompts focused**: One task per action call
   - ❌ "Analyze, suggest fixes, and generate tests"
   - ✅ Separate steps for each task

## Troubleshooting

### Schema Validation Fails

**Problem**: JSON output doesn't match schema

**Solution**: Be more explicit in the schema and prompt:
```yaml
output-schema: |
  {
    "field": "string - REQUIRED",
    "array": ["list of strings - REQUIRED, at least 1 item"]
  }
```

### Output Format Issues

**Problem**: Response includes markdown code fences when you wanted pure JSON

**Solution**: The system prompt already instructs against this, but you can reinforce:
```yaml
system-prompt: |
  Return ONLY valid JSON, no markdown fences, no other text.
  Start with { and end with }
```

### Token Doesn't Have Copilot Access

**Problem**: `secrets.GITHUB_TOKEN` doesn't have Copilot access

**Solution**: Use a Personal Access Token with Copilot access:
```yaml
github-token: ${{ secrets.COPILOT_TOKEN }}
```

## Contributing

Have a great example? Submit a PR with:
1. The workflow file in this directory
2. Documentation in this README
3. Test that it works in a real repository
4. Focus on practical GitHub workflow automation

## License

MIT - Feel free to use and modify these examples for your projects.
