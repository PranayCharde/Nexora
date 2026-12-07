/**
 * Validates req.body against a Zod schema and strips unknown fields.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return res.status(400).json({
        status: 'error',
        message: errors[0]?.message || 'Validation failed',
        errors,
      });
    }

    req.body = result.data;
    next();
  };
}

