import * as core from '@actions/core';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Interface for processing prompts and building system prompts
 */
export interface PromptProcessor {
  /**
   * Processes the user's prompt from either inline text or a file
   * @param promptText - Inline prompt text (optional)
   * @param promptFile - Path to file containing prompt (optional)
   * @returns The processed prompt text
   */
  processPrompt(promptText?: string, promptFile?: string): Promise<string>;
  
  /**
   * Processes the output schema from either inline text or a file
   * @param schemaText - Inline schema text (optional)
   * @param schemaFile - Path to file containing schema (optional)
   * @returns The processed schema text, or undefined if neither provided
   */
  processSchema(schemaText?: string, schemaFile?: string): Promise<string | undefined>;
  
  /**
   * Builds the system prompt with format instructions and schema
   * @param outputFormat - Desired output format (json, yaml, markdown, text)
   * @param outputSchema - Optional schema to guide output structure
   * @param additionalContext - Optional additional system prompt context
   * @returns The complete system prompt
   */
  buildSystemPrompt(outputFormat: string, outputSchema?: string, additionalContext?: string): string;
}

/**
 * Implementation of PromptProcessor for GitHub Actions workflows.
 * 
 * This class handles:
 * - Loading prompts from inline text or files
 * - Loading output schemas from inline text or files
 * - Building system prompts with format-specific instructions
 * - Embedding output schemas into system prompts
 */
export class ActionPromptProcessor implements PromptProcessor {
  /**
   * Processes the user's prompt from either inline text or a file.
   * 
   * GitHub Actions automatically interpolates expressions like ${{ }} before
   * the action receives the input, so no manual interpolation is needed.
   * 
   * @param promptText - Inline prompt text (optional)
   * @param promptFile - Path to file containing prompt (optional)
   * @returns The processed prompt text
   * @throws Error if neither or both parameters are provided
   * @throws Error if the specified file doesn't exist
   */
  async processPrompt(promptText?: string, promptFile?: string): Promise<string> {
    let finalPrompt = '';

    // Validate that exactly one input method is provided
    if (!promptText && !promptFile) {
      throw new Error('Either prompt or prompt-file must be provided');
    }

    if (promptText && promptFile) {
      throw new Error('Cannot specify both prompt and prompt-file, choose one');
    }

    // Load prompt from inline text
    if (promptText) {
      core.info('Using inline prompt');
      finalPrompt = promptText;
    } 
    // Load prompt from file
    else if (promptFile) {
      core.info(`Reading prompt from file: ${promptFile}`);
      
      if (!fs.existsSync(promptFile)) {
        throw new Error(`Prompt file not found: ${promptFile}`);
      }

      finalPrompt = fs.readFileSync(promptFile, 'utf-8');
    }

    // GitHub Actions expressions like ${{ }} are automatically interpolated
    // by GitHub Actions before our action receives the input, so no manual
    // interpolation is needed here

    core.debug(`Processed prompt (first 100 chars): ${finalPrompt.substring(0, 100)}...`);
    
    return finalPrompt;
  }

  /**
   * Processes the output schema from either inline text or a file.
   * 
   * @param schemaText - Inline schema text (optional)
   * @param schemaFile - Path to file containing schema (optional)
   * @returns The processed schema text, or undefined if neither provided
   * @throws Error if both parameters are provided
   * @throws Error if the specified file doesn't exist
   */
  async processSchema(schemaText?: string, schemaFile?: string): Promise<string | undefined> {
    // If neither is provided, return undefined (schema is optional)
    if (!schemaText && !schemaFile) {
      return undefined;
    }

    // Validate that only one input method is provided
    if (schemaText && schemaFile) {
      throw new Error('Cannot specify both output-schema and output-schema-file, choose one');
    }

    let finalSchema: string;

    // Load schema from inline text
    if (schemaText) {
      core.info('Using inline output schema');
      finalSchema = schemaText;
    } 
    // Load schema from file
    else if (schemaFile) {
      core.info(`Reading output schema from file: ${schemaFile}`);
      
      if (!fs.existsSync(schemaFile)) {
        throw new Error(`Output schema file not found: ${schemaFile}`);
      }

      finalSchema = fs.readFileSync(schemaFile, 'utf-8');
    } else {
      return undefined;
    }

    core.debug(`Processed schema (first 100 chars): ${finalSchema.substring(0, 100)}...`);
    
    return finalSchema;
  }

  /**
   * Builds a comprehensive system prompt with format instructions and schema.
   * 
   * The system prompt includes:
   * - Base instructions about the GitHub Actions environment
   * - Format-specific instructions (JSON, YAML, Markdown, or text)
   * - Output schema (if provided) embedded in format instructions
   * - Additional context (if provided)
   * 
   * @param outputFormat - Desired output format (json, yaml, markdown, text)
   * @param outputSchema - Optional schema to guide output structure
   * @param additionalContext - Optional additional system prompt context
   * @returns The complete system prompt to send to Copilot
   */
  buildSystemPrompt(outputFormat: string, outputSchema?: string, additionalContext?: string): string {
    // Base system prompt with general instructions
    const basePrompt = `You are GitHub Copilot running in a GitHub Actions workflow environment.

IMPORTANT INSTRUCTIONS:
1. You are being invoked as part of an automated CI/CD pipeline
2. Your response will be processed programmatically
3. Be concise, accurate, and follow the specified output format exactly
4. Do not include conversational elements or explanations unless specifically requested
`;

    let formatInstructions = '';
    
    // Build format-specific instructions based on output format
    switch (outputFormat.toLowerCase()) {
      case 'json':
        formatInstructions = `
OUTPUT FORMAT: JSON
- Your response MUST be valid JSON
- Do not include markdown code fences or any text outside the JSON
- Ensure proper escaping of special characters
- Use proper JSON data types (strings, numbers, booleans, arrays, objects)
`;
        // Embed schema if provided for JSON output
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
        // Embed schema if provided for YAML output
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
        // Embed schema if provided for Markdown output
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
        // Embed schema if provided for text output
        if (outputSchema) {
          formatInstructions += `
REQUIRED STRUCTURE:
${outputSchema}
`;
        }
        break;
    }

    // Combine base prompt with format instructions
    let fullPrompt = basePrompt + formatInstructions;

    // Append additional context if provided
    if (additionalContext) {
      fullPrompt += `\nADDITIONAL CONTEXT:\n${additionalContext}\n`;
    }

    return fullPrompt;
  }
}
