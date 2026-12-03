import { NotFoundError } from "../shared/errors/AppError.js";
import { buildIdentityKey } from "../shared/utils/identity.js";
import { candidateRepository } from "./candidate.repository.js";

export const candidateService = {
  async getById(id: string) {
    const candidate = await candidateRepository.findById(id);
    if (!candidate) {
      throw new NotFoundError("Candidato não encontrado");
    }
    return candidate;
  },

  async findOrCreate(input: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    city?: string | null;
    state?: string | null;
    professionalTitle?: string | null;
  }) {
    const identityKey = buildIdentityKey(input.email, input.phone);

    if (identityKey) {
      const existing = await candidateRepository.findByIdentityKey(identityKey);
      if (existing) {
        return candidateRepository.update(existing.id, {
          name: existing.name ?? input.name ?? null,
          email: existing.email ?? input.email ?? null,
          phone: existing.phone ?? input.phone ?? null,
          city: existing.city ?? input.city ?? null,
          state: existing.state ?? input.state ?? null,
          professionalTitle: existing.professionalTitle ?? input.professionalTitle ?? null,
        });
      }
    }

    return candidateRepository.create({
      name: input.name ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      city: input.city ?? null,
      state: input.state ?? null,
      professionalTitle: input.professionalTitle ?? null,
      identityKey,
    });
  },

  async mergeFromAnalysis(
    candidateId: string,
    input: {
      name?: string | null;
      email?: string | null;
      phone?: string | null;
      city?: string | null;
      state?: string | null;
      professionalTitle?: string | null;
    },
  ) {
    const candidate = await this.getById(candidateId);
    const identityKey = candidate.identityKey ?? buildIdentityKey(input.email ?? candidate.email, input.phone ?? candidate.phone);

    return candidateRepository.update(candidateId, {
      name: input.name ?? candidate.name,
      email: input.email ?? candidate.email,
      phone: input.phone ?? candidate.phone,
      city: input.city ?? candidate.city,
      state: input.state ?? candidate.state,
      professionalTitle: input.professionalTitle ?? candidate.professionalTitle,
      identityKey,
    });
  },

  async addNote(candidateId: string, content: string, jobId?: string | null) {
    await this.getById(candidateId);
    return candidateRepository.addNote({
      content,
      jobId: jobId ?? null,
      candidate: { connect: { id: candidateId } },
    });
  },

  async listNotes(candidateId: string) {
    await this.getById(candidateId);
    return candidateRepository.listNotes(candidateId);
  },
};
