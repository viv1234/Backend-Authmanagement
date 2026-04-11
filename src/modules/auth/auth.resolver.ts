import { Resolver, Mutation, Query, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { GqlAuthGuard } from './gql-auth.guard';
import { AuthResponse } from './models/auth-response.model';
import { User } from './models/user.model';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { UsersService } from '../users/users.service';

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService, private usersService: UsersService) {}

  // Mutation: register a new user
  @Mutation(() => User)
  register(@Args('input') input: RegisterInput) {
    return this.authService.register(input.name, input.email, input.password);
  }

  // Mutation: login and receive a JWT
  @Mutation(() => AuthResponse)
  login(@Args('input') input: LoginInput) {
    return this.authService.login(input.email, input.password);
  }

  // Query: get currently authenticated user (requires Bearer token)
  @UseGuards(GqlAuthGuard)
  @Query(() => User)
  me(@Context() context: any) {
    return context.req.user;
  }

  // Query: get all users (requires Bearer token)
  @UseGuards(GqlAuthGuard)
  @Query(() => [User])
  findAllUsers() {
    return this.usersService.findAllUsers();
  }
}
