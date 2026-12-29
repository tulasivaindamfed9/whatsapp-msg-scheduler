
export {};

declare global {
  namespace Express {
    // Adds the authenticated user's information to Express Request.
    interface Request {
      user?: {
        id: string;
      };
      
         // Stores the original request body for Meta signature verification.
      rawBody?: Buffer;
    }
  }
}
