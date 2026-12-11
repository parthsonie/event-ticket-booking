import { describe, it, expect, beforeEach } from "vitest";
import { AuthService } from "../../services/authService.js";
import { ConflictError } from "../../errors/AppError.js";

/**
 * Simple in-memory fake UserRepository for unit testing AuthService
 * without touching MySQL (Dependency Inversion Principle).
 */
function createFakeUserRepository() {
  const users = [];
  let nextId = 1;

  return {
    async findByEmail(email) {
      return users.find((user) => user.email === email) || null;
    },
    async create({ name, email, passwordHash, role }) {
      const user = {
        id: nextId++,
        name,
        email,
        passwordHash,
        role: role || "USER",
        createdAt: new Date(),
      };
      users.push(user);
      return user;
    },
  };
}

describe("AuthService - register", () => {
  let userRepository;
  let authService;

  beforeEach(() => {
    userRepository = createFakeUserRepository();
    authService = new AuthService(userRepository, {
      jwtSecret: "test-secret",
      jwtExpiresIn: "1d",
    });
  });

  it("registers a new user with a hashed password and omits passwordHash", async () => {
    // Arrange
    const input = {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password123!",
    };

    // Act
    const user = await authService.register(input);

    // Assert
    expect(user.id).toBe(1);
    expect(user.name).toBe("Aarav Sharma");
    expect(user.email).toBe("aarav@example.com");
    expect(user.role).toBe("USER");
    expect(user.passwordHash).toBeUndefined();

    const savedUser = await userRepository.findByEmail("aarav@example.com");
    expect(savedUser.passwordHash).not.toBe("Password123!");
    expect(savedUser.passwordHash.startsWith("$2")).toBe(true);
  });

  it("rejects registration when email is already taken", async () => {
    // Arrange
    await authService.register({
      name: "Aarav",
      email: "aarav@example.com",
      password: "Password123!",
    });

    // Act & Assert
    await expect(
      authService.register({
        name: "Another User",
        email: "aarav@example.com",
        password: "Password456!",
      })
    ).rejects.toThrow(ConflictError);
  });
});
