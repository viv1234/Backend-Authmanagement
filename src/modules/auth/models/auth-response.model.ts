import { ObjectType, Field } from '@nestjs/graphql';
import { User } from './user.model';

@ObjectType()
export class AuthResponse {
  @Field({ nullable: true })
  access_token?: string;

  @Field(() => User, { nullable: true })
  user?: User;
}
