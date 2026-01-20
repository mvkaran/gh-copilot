import { ActionPromptProcessor } from '../../src/utils/prompt-processor';
import * as fs from 'fs';
import * as core from '@actions/core';

// Mock the modules
jest.mock('fs');
jest.mock('@actions/core');

const mockFs = fs as jest.Mocked<typeof fs>;
const mockCore = core as jest.Mocked<typeof core>;

describe('ActionPromptProcessor', () => {
  let processor: ActionPromptProcessor;

  beforeEach(() => {
    processor = new ActionPromptProcessor();
    jest.clearAllMocks();
  });

  describe('processPrompt', () => {
    it('should process inline prompt text', async () => {
      const promptText = 'This is a test prompt';
      const result = await processor.processPrompt(promptText, undefined);
      
      expect(result).toBe(promptText);
      expect(mockCore.info).toHaveBeenCalledWith('Using inline prompt');
    });

    it('should process prompt from file', async () => {
      const promptFile = 'test-prompt.txt';
      const fileContent = 'File prompt content';
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(fileContent);
      
      const result = await processor.processPrompt(undefined, promptFile);
      
      expect(result).toBe(fileContent);
      expect(mockCore.info).toHaveBeenCalledWith(`Reading prompt from file: ${promptFile}`);
      expect(mockFs.readFileSync).toHaveBeenCalledWith(promptFile, 'utf-8');
    });

    it('should throw error if neither prompt text nor file provided', async () => {
      await expect(processor.processPrompt(undefined, undefined))
        .rejects.toThrow('Either prompt or prompt-file must be provided');
    });

    it('should throw error if both prompt text and file provided', async () => {
      await expect(processor.processPrompt('text', 'file.txt'))
        .rejects.toThrow('Cannot specify both prompt and prompt-file, choose one');
    });

    it('should throw error if prompt file does not exist', async () => {
      mockFs.existsSync.mockReturnValue(false);
      
      await expect(processor.processPrompt(undefined, 'missing.txt'))
        .rejects.toThrow('Prompt file not found: missing.txt');
    });
  });

  describe('processSchema', () => {
    it('should process inline schema text', async () => {
      const schemaText = '{"key": "value"}';
      const result = await processor.processSchema(schemaText, undefined);
      
      expect(result).toBe(schemaText);
      expect(mockCore.info).toHaveBeenCalledWith('Using inline output schema');
    });

    it('should process schema from file', async () => {
      const schemaFile = 'schema.json';
      const fileContent = '{"type": "object"}';
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(fileContent);
      
      const result = await processor.processSchema(undefined, schemaFile);
      
      expect(result).toBe(fileContent);
      expect(mockCore.info).toHaveBeenCalledWith(`Reading output schema from file: ${schemaFile}`);
    });

    it('should return undefined if neither schema text nor file provided', async () => {
      const result = await processor.processSchema(undefined, undefined);
      expect(result).toBeUndefined();
    });

    it('should throw error if both schema text and file provided', async () => {
      await expect(processor.processSchema('text', 'file.txt'))
        .rejects.toThrow('Cannot specify both output-schema and output-schema-file, choose one');
    });

    it('should throw error if schema file does not exist', async () => {
      mockFs.existsSync.mockReturnValue(false);
      
      await expect(processor.processSchema(undefined, 'missing.json'))
        .rejects.toThrow('Output schema file not found: missing.json');
    });
  });

  describe('buildSystemPrompt', () => {
    it('should build system prompt with JSON format', () => {
      const result = processor.buildSystemPrompt('json');
      
      expect(result).toContain('GitHub Copilot');
      expect(result).toContain('OUTPUT FORMAT: JSON');
      expect(result).toContain('valid JSON');
    });

    it('should build system prompt with YAML format', () => {
      const result = processor.buildSystemPrompt('yaml');
      
      expect(result).toContain('OUTPUT FORMAT: YAML');
      expect(result).toContain('valid YAML');
    });

    it('should build system prompt with Markdown format', () => {
      const result = processor.buildSystemPrompt('markdown');
      
      expect(result).toContain('OUTPUT FORMAT: Markdown');
      expect(result).toContain('well-formatted Markdown');
    });

    it('should build system prompt with text format', () => {
      const result = processor.buildSystemPrompt('text');
      
      expect(result).toContain('OUTPUT FORMAT: Plain Text');
    });

    it('should include schema in JSON format instructions', () => {
      const schema = '{"name": "string", "value": "number"}';
      const result = processor.buildSystemPrompt('json', schema);
      
      expect(result).toContain('REQUIRED JSON STRUCTURE');
      expect(result).toContain(schema);
    });

    it('should include schema in YAML format instructions', () => {
      const schema = 'name: string\nvalue: number';
      const result = processor.buildSystemPrompt('yaml', schema);
      
      expect(result).toContain('REQUIRED YAML STRUCTURE');
      expect(result).toContain(schema);
    });

    it('should include additional context', () => {
      const context = 'You are an expert developer';
      const result = processor.buildSystemPrompt('text', undefined, context);
      
      expect(result).toContain('ADDITIONAL CONTEXT');
      expect(result).toContain(context);
    });

    it('should handle unknown format', () => {
      const result = processor.buildSystemPrompt('unknown-format');
      
      expect(result).toContain('OUTPUT FORMAT: Plain Text');
    });
  });
});
