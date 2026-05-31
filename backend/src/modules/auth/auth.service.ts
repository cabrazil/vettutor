import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../shared/prisma';
import { env } from '../../config/env';
import { SignupInput, LoginInput } from './auth.schema';
import { ConflictError, UnauthorizedError, ForbiddenError } from '../../shared/errors';
import { UserRole } from '../../shared/types';
import logger from '../../utils/logger';

export class AuthService {
  /**
   * Cria um novo Tenant (Clínica) e o seu primeiro usuário proprietário (OWNER)
   */
  public async signup(data: SignupInput) {
    const slug = data.clinicSlug.toLowerCase().trim();

    // 1. Verifica se a clínica já existe com o mesmo slug
    const existingClinic = await prisma.clinic.findUnique({
      where: { slug },
    });

    if (existingClinic) {
      throw new ConflictError('Este slug de clínica já está em uso.');
    }

    // 2. Transação para criar clínica e proprietário de forma atômica
    const passwordHash = await bcrypt.hash(data.ownerPassword, 10);

    const result = await prisma.$transaction(async (tx) => {
      // Cria a clínica
      const clinic = await tx.clinic.create({
        data: {
          name: data.clinicName,
          slug,
          email: data.clinicEmail || null,
          phone: data.clinicPhone || null,
          address: data.clinicAddress || null,
        },
      });

      // Cria o usuário proprietário (OWNER)
      const user = await tx.user.create({
        data: {
          clinicId: clinic.id,
          name: data.ownerName,
          email: data.ownerEmail.toLowerCase().trim(),
          passwordHash,
          role: UserRole.OWNER,
        },
      });

      return { clinic, user };
    });

    logger.info(`Nova clínica registrada: ${result.clinic.name} (${result.clinic.slug})`);

    return {
      clinic: {
        id: result.clinic.id,
        name: result.clinic.name,
        slug: result.clinic.slug,
      },
      owner: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
      },
    };
  }

  /**
   * Autentica um usuário de uma clínica específica e retorna um token JWT
   */
  public async login(data: LoginInput) {
    const slug = data.clinicSlug.toLowerCase().trim();
    const email = data.email.toLowerCase().trim();

    // 1. Localiza a clínica pelo slug
    const clinic = await prisma.clinic.findUnique({
      where: { slug },
    });

    if (!clinic) {
      throw new UnauthorizedError('Credenciais inválidas. Verifique o slug da clínica.');
    }

    // 2. Verifica se a clínica está ativa
    if (!clinic.isActive) {
      throw new ForbiddenError('Acesso suspenso. Esta clínica encontra-se inativa.');
    }

    // 3. Localiza o usuário na clínica informada
    const user = await prisma.user.findUnique({
      where: {
        clinicId_email: {
          clinicId: clinic.id,
          email,
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError('Credenciais inválidas. E-mail ou senha incorretos.');
    }

    // 4. Verifica se o usuário está ativo
    if (!user.isActive) {
      throw new ForbiddenError('Seu usuário está inativo. Entre em contato com o administrador.');
    }

    // 5. Valida a senha
    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedError('Credenciais inválidas. E-mail ou senha incorretos.');
    }

    // 6. Gera o token JWT
    const token = jwt.sign(
      {
        userId: user.id,
        clinicId: clinic.id,
        role: user.role,
        email: user.email,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any },
    );

    logger.info(`Usuário logado com sucesso: ${user.email} na clínica ${clinic.slug}`);

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      clinic: {
        id: clinic.id,
        name: clinic.name,
        slug: clinic.slug,
        plan: clinic.plan,
      },
    };
  }
}
