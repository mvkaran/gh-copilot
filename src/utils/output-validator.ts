import * as core from '@actions/core';
import * as yaml from 'js-yaml';
import Ajv from 'ajv';

export interface ValidationResult {
  valid: boolean;
  errors?: string[];
}

export interface OutputValidator {
  validate(content: string, format: string): ValidationResult;
}

export class FormatValidator implements OutputValidator {
  private ajv: Ajv;

  constructor() {
    this.ajv = new Ajv({ allErrors: true });
  }

  validate(content: string, format: string): ValidationResult {
    core.info(`Validating output format: ${format}`);

    switch (format.toLowerCase()) {
      case 'json':
        return this.validateJSON(content);
      
      case 'yaml':
        return this.validateYAML(content);
      
      case 'markdown':
        return this.validateMarkdown(content);
      
      case 'text':
        // Text doesn't need validation
        return { valid: true };
      
      default:
        // For custom formats, we just check it's not empty
        core.info(`Unknown format '${format}', performing basic validation`);
        return {
          valid: content.trim().length > 0,
          errors: content.trim().length === 0 ? ['Output is empty'] : undefined
        };
    }
  }

  private validateJSON(content: string): ValidationResult {
    try {
      // Try to parse the JSON
      JSON.parse(content);
      core.info('✓ JSON validation passed');
      return { valid: true };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      core.error(`✗ JSON validation failed: ${errorMsg}`);
      return {
        valid: false,
        errors: [`Invalid JSON: ${errorMsg}`]
      };
    }
  }

  private validateYAML(content: string): ValidationResult {
    try {
      // Try to parse the YAML
      yaml.load(content);
      core.info('✓ YAML validation passed');
      return { valid: true };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      core.error(`✗ YAML validation failed: ${errorMsg}`);
      return {
        valid: false,
        errors: [`Invalid YAML: ${errorMsg}`]
      };
    }
  }

  private validateMarkdown(content: string): ValidationResult {
    // Basic markdown validation - check for common markdown patterns
    const hasContent = content.trim().length > 0;
    
    if (!hasContent) {
      return {
        valid: false,
        errors: ['Markdown content is empty']
      };
    }

    // We could add more sophisticated markdown validation here
    // For now, we just check it's not empty
    core.info('✓ Markdown validation passed (basic check)');
    return { valid: true };
  }
}
