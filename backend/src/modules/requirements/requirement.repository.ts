import type { Prisma } from "@prisma/client";
import { prisma } from "../shared/prisma.js";

export const requirementRepository = {
  listByJob(jobId: string, where: Prisma.JobRequirementWhereInput = {}) {
    return prisma.jobRequirement.findMany({
      where: { jobId, ...where },
      orderBy: [{ kind: "asc" }, { sortOrder: "asc" }],
    });
  },

  findById(id: string) {
    return prisma.jobRequirement.findUnique({ where: { id } });
  },

  create(data: Prisma.JobRequirementCreateInput) {
    return prisma.jobRequirement.create({ data });
  },

  update(id: string, data: Prisma.JobRequirementUpdateInput) {
    return prisma.jobRequirement.update({ where: { id }, data });
  },

  delete(id: string) {
    return prisma.jobRequirement.delete({ where: { id } });
  },

  updateWeights(items: Array<{ id: string; weight: number }>) {
    return prisma.$transaction(
      items.map((item) =>
        prisma.jobRequirement.update({
          where: { id: item.id },
          data: { weight: item.weight },
        }),
      ),
    );
  },

  async importMany(
    jobId: string,
    items: Array<{
      name: string;
      description: string;
      category: Prisma.JobRequirementCreateManyInput["category"];
      kind: Prisma.JobRequirementCreateManyInput["kind"];
      weight: number;
    }>,
    mode: "append" | "replace",
  ) {
    return prisma.$transaction(async (tx) => {
      if (mode === "replace") {
        await tx.jobRequirement.deleteMany({ where: { jobId } });
      }
      const existing = await tx.jobRequirement.count({ where: { jobId } });
      await tx.jobRequirement.createMany({
        data: items.map((item, index) => ({
          ...item,
          jobId,
          sortOrder: existing + index,
        })),
      });
      return tx.jobRequirement.findMany({
        where: { jobId },
        orderBy: [{ kind: "asc" }, { sortOrder: "asc" }],
      });
    });
  },
};
