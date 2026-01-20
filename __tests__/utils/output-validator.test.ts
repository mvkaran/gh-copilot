import { FormatValidator } from '../../src/utils/output-validator';
import * as core from '@actions/core';
import * as yaml from 'js-yaml';

jest.mock('@actions/core');
jest.mock('js-yaml');

const mockCore = core as jest.Mocked<typeof core>;
const mockYaml = yaml as jest.Mocked<typeof yaml>;

describe('FormatValidator', () => {
  let validator: FormatValidator;

  beforeEach(() => {
    validator = new FormatValidator();
    jest.clearAllMocks();
  });

  describe('validate JSON', () => {
    it('should validate valid JSON', () => {
      const validJson = '{"key": "value", "number": 123}';
      const result = validator.validate(validJson, 'json');
      
      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
      expect(mockCore.info).toHaveBeenCalledWith('✓ JSON validation passed');
    });

    it('should invalidate malformed JSON', () => {
      const invalidJson = '{invalid json}';
      const result = validator.validate(invalidJson, 'json');
      
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors![0]).toContain('Invalid JSON');
    });

    it('should invalidate incomplete JSON', () => {
      const incompleteJson = '{"key": "value"';
      const result = validator.validate(incompleteJson, 'json');
      
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should validate JSON arrays', () => {
      const jsonArray = '[1, 2, 3, "test"]';
      const result = validator.validate(jsonArray, 'json');
      
      expect(result.valid).toBe(true);
    });

    it('should validate empty JSON object', () => {
      const emptyJson = '{}';
      const result = validator.validate(emptyJson, 'json');
      
      expect(result.valid).toBe(true);
    });
  });

  describe('validate YAML', () => {
    it('should validate valid YAML', () => {
      const validYaml = 'key: value\nnumber: 123';
      mockYaml.load.mockReturnValue({ key: 'value', number: 123 });
      
      const result = validator.validate(validYaml, 'yaml');
      
      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
      expect(mockCore.info).toHaveBeenCalledWith('✓ YAML validation passed');
    });

    it('should invalidate malformed YAML', () => {
      const invalidYaml = 'key: value\n  invalid: indentation';
      mockYaml.load.mockImplementation(() => {
        throw new Error('YAML parse error');
      });
      
      const result = validator.validate(invalidYaml, 'yaml');
      
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors![0]).toContain('Invalid YAML');
    });

    it('should validate YAML with nested structures', () => {
      const nestedYaml = 'parent:\n  child: value';
      mockYaml.load.mockReturnValue({ parent: { child: 'value' } });
      
      const result = validator.validate(nestedYaml, 'yaml');
      
      expect(result.valid).toBe(true);
    });
  });

  describe('validate Markdown', () => {
    it('should validate non-empty Markdown', () => {
      const validMarkdown = '# Heading\n\nSome content';
      const result = validator.validate(validMarkdown, 'markdown');
      
      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
    });

    it('should invalidate empty Markdown', () => {
      const emptyMarkdown = '';
      const result = validator.validate(emptyMarkdown, 'markdown');
      
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors![0]).toBe('Markdown content is empty');
    });

    it('should invalidate whitespace-only Markdown', () => {
      const whitespaceMarkdown = '   \n\n  ';
      const result = validator.validate(whitespaceMarkdown, 'markdown');
      
      expect(result.valid).toBe(false);
    });

    it('should validate Markdown with various elements', () => {
      const complexMarkdown = '# Title\n\n- List item\n- Another item\n\n```code```';
      const result = validator.validate(complexMarkdown, 'markdown');
      
      expect(result.valid).toBe(true);
    });
  });

  describe('validate text', () => {
    it('should always validate text format', () => {
      const text = 'Any text content';
      const result = validator.validate(text, 'text');
      
      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
    });

    it('should validate empty text', () => {
      const emptyText = '';
      const result = validator.validate(emptyText, 'text');
      
      expect(result.valid).toBe(true);
    });
  });

  describe('validate custom format', () => {
    it('should validate non-empty custom format', () => {
      const content = 'Some custom formatted content';
      const result = validator.validate(content, 'custom-format');
      
      expect(result.valid).toBe(true);
      expect(mockCore.info).toHaveBeenCalledWith("Unknown format 'custom-format', performing basic validation");
    });

    it('should invalidate empty custom format', () => {
      const emptyContent = '';
      const result = validator.validate(emptyContent, 'custom-format');
      
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors![0]).toBe('Output is empty');
    });
  });

  describe('format validation logging', () => {
    it('should log validation start', () => {
      validator.validate('{}', 'json');
      expect(mockCore.info).toHaveBeenCalledWith('Validating output format: json');
    });

    it('should log validation errors', () => {
      validator.validate('{invalid}', 'json');
      expect(mockCore.error).toHaveBeenCalled();
    });
  });
});
