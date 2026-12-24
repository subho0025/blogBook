export interface ProfileSummary {
    userId: string;
    username: string;
    name: string;
    bio: string | null;
    createdAt: string;
}

export interface Profile extends ProfileSummary {
    followerCount: number;
    followingCount: number;
    postCount: number;
    isFollowing: boolean;
}

export interface MyProfile extends Profile {
    email: string;
    emailVerified: boolean;
}

export interface SavedProfile {
    userId: string;
    username: string;
    bio: string | null;
    updatedAt: string;
}

export interface CreateProfileInput {
    username: string;
    bio?: string;
}

export interface UpdateProfileInput {
    bio: string | null;
}