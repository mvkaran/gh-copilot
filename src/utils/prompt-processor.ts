import * as core from '@actions/core';
import * as fs from 'fs';
import * as path from 'path';

export interface PromptProcessor {
  processPrompt(promptText?: string, promptFile?: string): Promise<string>;
  buildSystemPrompt(outputFormat: string, outputSchema?: string, additionalContext?: string): string;
}

export class ActionPromptProcessor implements PromptProcessor {
  async processPrompt(promptText?: string, promptFile?: string): Promise<string> {
    let finalPrompt = '';

    if (!promptText && !promptFile) {
      throw new Error('Either prompt or prompt-file must be provided');
    }

    if (promptText && promptFile) {
      throw new Error('Cannot specify both prompt and prompt-file, choose one');
    }

    if (promptText) {
      core.info('Using inline prompt');
      finalPrompt = promptText;
    } else if (promptFile) {
      core.info(`Reading prompt from file: ${promptFile}`);
      
      if (!fs.existsSync(promptFile)) {
        throw new Error(`Prompt file not found: ${promptFile}`);
      }

      finalPrompt = fs.readFileSync(promptFile, 'utf-8');
    }

    // The interpolation of GitHub Actions expressions like ${{ }} happens
    // automatically by GitHub Actions before our action receives the input
    // So we don't need to manually interpolate those here

    core.debug(`Processed prompt (first 100 chars): ${finalPrompt.substring(0, 100)}...`);
    
    return finalPrompt;
  }

  buildSystemPrompt(outputFormat: string, outputSchema?: string, additionalContext?: string): string {
    const basePrompt = `You are GitHub Copilot running in a GitHub Actions workflow environment.

IMPORTANT INSTRUCTIONS:
1. You are being invoked as part of an automated CI/CD pipeline
2. Your response will be processed programmatically
3. Be concise, accurate, and follow the specified output format exactly
4. Do not include conversational elements or explanations unless specifically requested
`;

    let formatInstructions = '';
    
    switch (outputFormat.toLowerCase()) {
      case 'json':
        formatInstructions = `
OUTPUT FORMAT: JSON
- Your response MUST be valid JSON
- Do not include markdown code fences or any text outside the JSON
- Ensure proper escaping of special characters
- Use proper JSON data types (strings, numbers, booleans, arrays, objects)
`;
        if (outputSchema) {
          formatInstructions += `
REQUIRED JSON STRUCTURE:
${outputSchema}

Your response must conform exactly to this structure.
`;
        }
        break;
      
      case 'yaml':
        formatInstructions = `
OUTPUT FORMAT: YAML
- Your response MUST be valid YAML
- Do not include markdown code fences or any text outside the YAML
- Use proper YAML indentation (2 spaces)
- Follow YAML syntax strictly
`;
        if (outputSchema) {
          formatInstructions += `
REQUIRED YAML STRUCTURE:
${outputSchema}

Your response must conform exactly to this structure.
`;
        }
        break;
      
      case 'markdown':
        formatInstructions = `
OUTPUT FORMAT: Markdown
- Your response should be well-formatted Markdown
- Use appropriate headers, lists, and formatting
- Ensure links and code blocks are properly formatted
`;
        if (outputSchema) {
          formatInstructions += `
REQUIRED STRUCTURE:
${outputSchema}
`;
        }
        break;
      
      case 'text':
      default:
        formatInstructions = `
OUTPUT FORMAT: Plain Text
- Your response should be clear and well-structured
- Use appropriate line breaks and formatting for readability
`;
        if (outputSchema) {
          formatInstructions += `
REQUIRED STRUCTURE:
${outputSchema}
`;
        }
        break;
    }

    let fullPrompt = basePrompt + formatInstructions;

    if (additionalContext) {
      fullPrompt += `\nADDITIONAL CONTEXT:\n${additionalContext}\n`;
    }

    return fullPrompt;
  }
}
