import { ExecutionContext } from "../runtime/context";

/**
 * Immutable command object detailing an intended mutation on the Object Graph.
 */
export interface Command {
  readonly commandId: string;
  readonly commandType: string; // e.g., 'CREATE_ENTITY', 'UPDATE_STYLE', 'EDIT_TEXT'
  readonly entityId: string;
  readonly actorId: string;
  readonly workspaceId: string;
  readonly projectId: string;
  readonly timestamp: Date;
  readonly payload: Record<string, any>;
  readonly expectedVersion?: number;
  readonly correlationId: string;
  readonly metadata?: Record<string, any>;
}

/**
 * Response structure returned after a command handler runs.
 * If successful, provides the inverseCommand to support undo/redo capabilities.
 */
export interface CommandResult {
  readonly success: boolean;
  readonly error?: string;
  readonly inverseCommand?: Command;
}

/**
 * Core interface for command handlers.
 */
export interface CommandHandler<T extends Command = Command> {
  validate(command: T, context: ExecutionContext): Promise<boolean>;
  execute(command: T, context: ExecutionContext): Promise<CommandResult>;
}

/**
 * Unified entry point for executing mutations on the creative operating system state.
 * Validates, authorizes, routes, and maintains an append-only execution/undo replay log.
 */
export class CommandBus {
  private handlers = new Map<string, CommandHandler<any>>();
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  /**
   * Register a handler for a specific command type code.
   */
  public registerHandler<T extends Command>(commandType: string, handler: CommandHandler<T>): void {
    if (this.handlers.has(commandType)) {
      throw new Error(`CommandBus: Handler is already registered for command type '${commandType}'`);
    }
    this.handlers.set(commandType, handler);
  }

  /**
   * Dispatches a command to its corresponding registered handler.
   */
  public async dispatch(command: Command, context: ExecutionContext): Promise<CommandResult> {
    const handler = this.handlers.get(command.commandType);
    if (!handler) {
      return {
        success: false,
        error: `CommandBus: No registered handler found for command type '${command.commandType}'.`,
      };
    }

    try {
      // 1. Validate payload + authorization checks
      const isValid = await handler.validate(command, context);
      if (!isValid) {
        return {
          success: false,
          error: `CommandBus: Validation rejected command '${command.commandId}' of type '${command.commandType}'.`,
        };
      }

      // 2. Execute mutation
      const result = await handler.execute(command, context);
      if (result.success && result.inverseCommand) {
        // Save inverse command for replay history
        this.undoStack.push(result.inverseCommand);
        this.redoStack = []; // Clear redo chain on new user action
      }

      return result;
    } catch (err: any) {
      return {
        success: false,
        error: `CommandBus: Uncaught execution error in handler: ${err?.message || err}`,
      };
    }
  }

  /**
   * Triggers an undo action by popping from the undoStack and dispatching the inverse command.
   */
  public async undo(context: ExecutionContext): Promise<CommandResult> {
    const inverse = this.undoStack.pop();
    if (!inverse) {
      return { success: false, error: "Undo history stack is empty." };
    }

    const handler = this.handlers.get(inverse.commandType);
    if (!handler) {
      return { success: false, error: `No handler found for inverse command type: ${inverse.commandType}` };
    }

    const result = await handler.execute(inverse, context);
    if (result.success && result.inverseCommand) {
      // The inverse of an inverse command is the original command, push to redo
      this.redoStack.push(result.inverseCommand);
    }

    return result;
  }

  /**
   * Triggers a redo action by popping from the redoStack and dispatching the command.
   */
  public async redo(context: ExecutionContext): Promise<CommandResult> {
    const redoCommand = this.redoStack.pop();
    if (!redoCommand) {
      return { success: false, error: "Redo history stack is empty." };
    }

    const handler = this.handlers.get(redoCommand.commandType);
    if (!handler) {
      return { success: false, error: `No handler found for command type: ${redoCommand.commandType}` };
    }

    const result = await handler.execute(redoCommand, context);
    if (result.success && result.inverseCommand) {
      this.undoStack.push(result.inverseCommand);
    }

    return result;
  }
}
