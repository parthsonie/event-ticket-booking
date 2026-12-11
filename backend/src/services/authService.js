import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ConflictError, UnauthorizedError } from "../errors/AppError.js";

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

  /**
   * Verifies user credentials and returns a signed JWT + safe user profile.
   * Throws UnauthorizedError (401) with a generic message on any mismatch.
   */
  async login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      this.tokenConfig.jwtSecret,
      { expiresIn: this.tokenConfig.jwtExpiresIn }
    );

    return {
      token,
      user: toSafeUser(user),
    };
  }
}
