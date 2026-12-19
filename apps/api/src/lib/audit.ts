import type { FastifyRequest } from 'fastify';
import { AuditLog } from '@j3d/server-core';

export function audit(req: FastifyRequest, action: string, target?: string, meta?: Record<string, unknown>) {
  const a = req.auth;
  AuditLog.create({
    userId: a?.user._id,
    businessId: a?.business._id,
    action,
    target,
    ip: req.ip,
    meta,
  }).catch((e) => req.log.error(e, 'audit log failed'));
}
