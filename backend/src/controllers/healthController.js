export function createHealthController(prisma) {
  return {
    live(_req, res) {
      res.status(200).json({
        success: true,
        data: { status: 'ok', service: 'house-of-bore-api', version: 'v1', timestamp: new Date().toISOString() },
      });
    },
    async ready(_req, res) {
      try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({ success: true, data: { status: 'ready', database: 'connected' } });
      } catch {
        res.status(503).json({ success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'The service is not ready.' } });
      }
    },
  };
}
