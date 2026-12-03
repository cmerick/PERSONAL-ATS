import type { Prisma } from "@prisma/client";
import { prisma } from "../shared/prisma.js";

export const candidateRepository = {
  findById(id: string) {
    return prisma.candidate.findUnique({
      where: { id },
      include: {
        notes: { orderBy: { createdAt: "desc" } },
        resumes: {
          include: {
            job: { select: { id: true, title: true } },
            analyses: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
      },
    });
  },

  findByIdentityKey(identityKey: string) {
    return prisma.candidate.findUnique({ where: { identityKey } });
  },

  create(data: Prisma.CandidateCreateInput) {
    return prisma.candidate.create({ data });
  },

  update(id: string, data: Prisma.CandidateUpdateInput) {
    return prisma.candidate.update({ where: { id }, data });
  },

  addNote(data: Prisma.CandidateNoteCreateInput) {
    return prisma.candidateNote.create({ data });
  },

  listNotes(candidateId: string) {
    return prisma.candidateNote.findMany({
      where: { candidateId },
      orderBy: { createdAt: "desc" },
    });
  },
};
