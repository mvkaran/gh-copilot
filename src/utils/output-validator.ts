import * as core from '@actions/core';
import * as yaml from 'js-yaml';

/**
 * Result of output format validation
 */
export interface ValidationResult {
  /** Whether the content is valid for the specified format */
  valid: boolean;
  /** Array of error messages if validation failed */
  errors?: string[];
}

/**
 * Interface for output format validation operations
 */
export interface OutputValidator {
  /**
   * Validates that content matches the specified format
   * @param content - The content to validate
   * @param format - The expected format (json, yaml, markdown, text)
   * @returns Validation result with status and any errors
   */
  validate(content: string, format: string): ValidationResult;
}

/**
 * Implementation of OutputValidator that validates various output formats.
 * 
 * This class handles format validation for:
 * - JSON: Validates syntax using JSON.parse()
 * - YAML: Validates syntax using js-yaml parser
 * - Markdown: Basic validation (non-empty content)
 * - Text: No validation (always valid)
 * - Custom formats: Basic non-empty validation
 * 
 * The validator ensures that Copilot's response conforms to the expected
 * format before the workflow processes it, preventing downstream errors.
 */
export class FormatValidator implements OutputValidator {
  /**
   * Validates content against the specified format.
   * 
   * This method:
   * 1. Identifies the format type
   * 2. Calls the appropriate validation method
   * 3. Returns a result indicating success or failure with error details
   * 
   * @param content - The content string to validate
   * @param format - The expected format (json, yaml, markdown, text, or custom)
   * @returns ValidationResult with valid flag and optional error messages
   */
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
        // Plain text doesn't need validation - any content is valid
        return { valid: true };
      
      default:
        // For custom/unknown formats, perform basic non-empty validation
        core.info(`Unknown format '${format}', performing basic validation`);
        return {
          valid: content.trim().length > 0,
          errors: content.trim().length === 0 ? ['Output is empty'] : undefined
        };
    }
  }

  /**
   * Validates JSON syntax by attempting to parse the content.
   * 
   * @param content - The JSON string to validate
   * @returns ValidationResult indicating if the JSON is valid
   */
  private validateJSON(content: string): ValidationResult {
    try {
      // Try to parse the JSON - will throw if invalid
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

  /**
   * Validates YAML syntax by attempting to parse the content.
   * 
   * Uses the js-yaml library which provides comprehensive YAML parsing
   * and validation according to YAML 1.2 specification.
   * 
   * @param content - The YAML string to validate
   * @returns ValidationResult indicating if the YAML is valid
   */
  private validateYAML(content: string): ValidationResult {
    try {
      // Try to parse the YAML - will throw if invalid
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

  /**
   * Validates Markdown content with basic checks.
   * 
   * Currently performs only basic validation (non-empty content).
   * Could be extended to validate:
   * - Valid markdown syntax
   * - Presence of expected elements (headers, lists, etc.)
   * - Proper link formatting
   * 
   * @param content - The Markdown string to validate
   * @returns ValidationResult indicating if the Markdown is valid
   */
  private validateMarkdown(content: string): ValidationResult {
    // Basic markdown validation - check for non-empty content
    const hasContent = content.trim().length > 0;
    
    if (!hasContent) {
      return {
        valid: false,
        errors: ['Markdown content is empty']
      };
    }

    // More sophisticated markdown validation could be added here
    // For now, we just verify it's not empty
    core.info('✓ Markdown validation passed (basic check)');
    return { valid: true };
  }
}
