export type Severity = "INFO" | "WARNING" | "ERROR";

/**
 * Diagnostic issue identified during validation processes.
 */
export interface ValidationIssue {
  readonly ruleName: string;
  readonly severity: Severity;
  readonly message: string;
  readonly path?: string;
}

/**
 * Result returned by execution of validation pipelines.
 */
export interface ValidationResult {
  readonly isValid: boolean;
  readonly issues: ValidationIssue[];
}

/**
 * A single evaluation rule inside validation pipelines.
 */
export interface Rule<T> {
  readonly name: string;
  readonly severity: Severity;
  validate(value: T): Promise<string | null>;
}

/**
 * Standard Validator interface.
 */
export interface Validator<T> {
  validate(value: T): Promise<ValidationResult>;
}

/**
 * Reusable validation pipeline that executes registered rules sequentially.
 */
export class ValidationPipeline<T> implements Validator<T> {
  private rules: Rule<T>[] = [];

  /**
   * Adds a validation rule to this pipeline.
   */
  public addRule(rule: Rule<T>): this {
    this.rules.push(rule);
    return this;
  }

  /**
   * Evaluates all rules against the target value.
   * If any rules return validation errors of severity 'ERROR', isValid is marked false.
   */
  public async validate(value: T): Promise<ValidationResult> {
    const issues: ValidationIssue[] = [];
    let isValid = true;

    for (const rule of this.rules) {
      try {
        const message = await rule.validate(value);
        if (message) {
          issues.push({
            ruleName: rule.name,
            severity: rule.severity,
            message,
          });

          if (rule.severity === "ERROR") {
            isValid = false;
          }
        }
      } catch (err: any) {
        issues.push({
          ruleName: rule.name,
          severity: "ERROR",
          message: `Validation execution failed: ${err?.message || err}`,
        });
        isValid = false;
      }
    }

    return { isValid, issues };
  }
}
