import { prisma } from '../../shared/prisma';
import { NotFoundError } from '../../shared/errors';
import { UpdateClinicInput } from './clinic.schema';

export class ClinicService {
  /**
   * Retorna os dados da clínica do contexto atual
   */
  public async getProfile(clinicId: string) {
    const clinic = await prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundError('Clínica');
    }

    return clinic;
  }

  /**
   * Atualiza os dados da clínica autenticada
   */
  public async updateProfile(clinicId: string, data: UpdateClinicInput) {
    const clinic = await prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundError('Clínica');
    }

    const updatedClinic = await prisma.clinic.update({
      where: { id: clinicId },
      data: {
        name: data.name,
        email: data.email === '' ? null : data.email,
        phone: data.phone,
        address: data.address,
      },
    });

    return updatedClinic;
  }
}
