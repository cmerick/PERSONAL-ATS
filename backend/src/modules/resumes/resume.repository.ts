import type { Prisma } from "@prisma/client";
import { prisma } from "../shared/prisma.js";

export const resumeRepository = {
  listByJob(jobId: string) {
    return prisma.resume.findMany({
      where: { jobId },
      orderBy: { importedAt: "desc" },
      include: {
        candidate: true,
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
  },

  findById(id: string) {
    return prisma.resume.findUnique({
      where: { id },
      include: {
        candidate: true,
        job: { select: { id: true, title: true } },
        analyses: { orderBy: { createdAt: "desc" } },
      },
    });
  },

  findByHash(jobId: string, contentHash: string) {
    return prisma.resume.findUnique({
      where: { jobId_contentHash: { jobId, contentHash } },
    });
  },

  create(data: Prisma.ResumeCreateInput) {
    return prisma.resume.create({
      data,
      include: { candidate: true },
    });
  },

  update(id: string, data: Prisma.ResumeUpdateInput) {
    return prisma.resume.update({
      where: { id },
      data,
      include: { candidate: true },
    });
  },

  delete(id: string) {
    return prisma.resume.delete({ where: { id } });
  },
};
