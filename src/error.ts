class CustomError extends Error {
    constructor(public readonly code: number, message: string) {
        super(message);
        this.name = this.constructor.name;
    }
}

class UnauthorizedError extends CustomError {
    constructor(message: string) {
        super(401, message);
    }
}

class BadRequestError extends CustomError {
    constructor(message: string) {
        super(400, message);
    }
}

class InternalServerError extends CustomError {
    constructor(message: string) {
        super(500, message);
    }
}

export class RequestValidationError extends UnauthorizedError { }

export class PayloadValidationError extends BadRequestError { }

export class WebhookResolutionError extends InternalServerError { }

export class WebhookExecutionError extends CustomError {
    constructor(response: Response) {
        super(response.status, `${response.status}: ${response.statusText}`);
    }
}
