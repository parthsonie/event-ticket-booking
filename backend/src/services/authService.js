import bcrypt from "bcrypt";
import { ConflictError } from "../errors/AppError.js";

const BCRYPT_ROUNDS = 10;

/**
 * Strips sensitive fields before returning a user object to callers.
 */
function toSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * Handles user registration and login business rules.
 * Receives its repository via constructor injection (SOLID: Dependency Inversion).
 */
export class AuthService {
  constructor(userRepository, tokenConfig) {
    this.userRepository = userRepository;
    this.tokenConfig = tokenConfig;
  }

  /**
   * Registers a new standard USER account.
   * Throws ConflictError (409) if the email is already registered.
   */
  async register({ name, email, password }) {
    const normalizedEmail = email.trim().toLowerCase();

    // BUSINESS RULE: Every user account must have a unique email address.
    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictError("An account with this email already exists.", "EMAIL_TAKEN");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const createdUser = await this.userRepository.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "USER",
    });

    return toSafeUser(createdUser);
  }
}
