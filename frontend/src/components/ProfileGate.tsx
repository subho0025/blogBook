import { useQueryClient } from "@tanstack/react-query";
import { isSessionError, ProfileSessionContext, useCreateProfile, useMyProfile } from "@/hooks/useProfiles";
import { isAxiosError } from "axios";
import { useContext, useState, type SubmitEvent } from "react";
import { Outlet } from "react-router-dom";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { ArrowRight, AtSign, Loader2, UserRound } from "lucide-react";

interface ProfileGateProps{
    userId?: string;
}

export function ProfileGate({userId}: ProfileGateProps){

    const profile = useMyProfile(userId);
    const createProfile = useCreateProfile();

    const [username, setUsername] = useState("");

    const client = useQueryClient();
    const refreshSession = useContext(ProfileSessionContext);
    const sessionError = isSessionError(profile.error);

    const missing = isAxiosError(profile.error)
        && profile.error.response?.status === 404
        && profile.error.response.data?.code === "PROFILE_NOT_FOUND";

    if(!userId || (profile.data && !sessionError && !missing)) return <Outlet />;

    if(profile.isPending){
        return <p>Checking profile...</p>
    }

    if(!missing){
        return (
            <div role="alert">
                <p>{sessionError ? "Please verify your account." : "Couldn't load your profile."}</p>
                <Button disabled={profile.isFetching} onClick={async()=>{
                    if(sessionError){
                        await refreshSession();
                        await client.refetchQueries({queryKey: ["profiles", "me", userId], exact: true, type: "active"});
                    }else{
                        await profile.refetch();
                    }
                }}>
                    Retry
                </Button>
            </div>
        );
    }

    const valid = /^[a-z0-9_]+(?:\.[a-z0-9_]+)*$/.test(username.trim());

    function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();

        if(!userId || !valid || createProfile.isPending) return;

        createProfile.mutate({username: username.trim(), expectedUserId: userId}, {
            onError: (error)=>{
                if(isAxiosError(error) &&
                    error.response?.data?.code === "PROFILE_ALREADY_EXISTS"){
                    void profile.refetch();
                }
            }
        });
    }

    const usernameTaken = isAxiosError(createProfile.error)
        && createProfile.error.response?.data?.code === "USERNAME_TAKEN";

    return (
        <div className="mx-auto mt-16 w-full max-w-md px-4">
            <Card className="rounded-2xl border-border/60 shadow-sm">
                <CardHeader>
                    <div className="mb-3 flex size-12 items-center
                        justify-center rounded-xl bg-primary/10 text-primary">
                        <UserRound className="size-6" />
                    </div>

                    <CardTitle className="text-2xl">
                        Create your profile
                    </CardTitle>

                    <CardDescription>
                        Choose a unique username so others can find
                        you on BlogBook.
                    </CardDescription>
                </CardHeader>

                <form onSubmit={handleSubmit}>
                    <CardContent className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label htmlFor="username"
                                className="text-sm font-medium"
                            >
                                Username
                            </label>

                            <span className="text-xs text-muted-foreground">
                                {username.length}/30
                            </span>
                        </div>

                        <div className="relative">
                            <AtSign className="absolute left-3 top-1/2
                                size-4 -translate-y-1/2 text-muted-foreground" />

                            <Input id="username" placeholder="username"
                                className="h-11 pl-9" value={username}
                                required maxLength={30}
                                autoCapitalize="none" spellCheck={false}
                                disabled={createProfile.isPending}
                                aria-invalid={(!!username && !valid) || usernameTaken}
                                onChange={event=>{
                                    setUsername(event.target.value);
                                    if(createProfile.isError){
                                        createProfile.reset();
                                    }
                                }}
                            />
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Use lowercase letters, numbers, underscores
                            and periods.
                        </p>

                        {username && !valid && (
                            <p className="text-sm text-destructive">
                                Invalid username format.
                            </p>
                        )}

                        {createProfile.isError && (
                            <p role="alert" className="text-sm text-destructive">
                                {usernameTaken
                                    ? "That username is taken."
                                    : "Could not create your profile. Please try again."}
                            </p>
                        )}
                    </CardContent>

                    <CardFooter className="mt-6 flex-col gap-3">
                        <Button
                            type="submit"
                            className="h-11 w-full"
                            disabled={!valid || createProfile.isPending}
                        >
                            {createProfile.isPending ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Creating profile...
                                </>
                            ) : (
                                <>
                                    Create profile
                                    <ArrowRight className="size-4" />
                                </>
                            )}
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                            Your username cannot be changed later.
                        </p>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}