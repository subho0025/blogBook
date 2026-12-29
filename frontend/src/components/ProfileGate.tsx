import { useQueryClient } from "@tanstack/react-query";
import { isSessionError, ProfileSessionContext, useCreateProfile, useMyProfile } from "@/hooks/useProfiles";
import { isAxiosError } from "axios";
import { useContext, useState, type SubmitEvent } from "react";
import { Outlet } from "react-router-dom";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { ArrowRight, AtSign, CircleAlert, Loader2, RefreshCw, UserRound } from "lucide-react";

interface ProfileGateProps{
    userId?: string;
}

export function ProfileGate({userId}: ProfileGateProps){

    const profile = useMyProfile(userId);
    const createProfile = useCreateProfile();

    const [username, setUsername] = useState("");
    const [retrying, setRetrying] = useState(false);

    const client = useQueryClient();
    const refreshSession = useContext(ProfileSessionContext);
    const sessionError = isSessionError(profile.error);

    const missing = isAxiosError(profile.error)
        && profile.error.response?.status === 404
        && profile.error.response.data?.code === "PROFILE_NOT_FOUND";

    if(!userId || (profile.data && !sessionError && !missing)) return <Outlet />;

    if(profile.isPending){
        return (
            <div role="status" className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-12 text-sm text-muted-foreground">
                <Loader2 className="size-4 motion-safe:animate-spin"/>
                Checking profile...
            </div>
        );
    }

    if(!missing){
        return (
            <div className="mx-auto w-full max-w-md px-3 py-8 sm:py-12">
                <Card role="alert" className="items-center gap-4 rounded-2xl p-6 text-center">
                    <div className="rounded-full bg-destructive/10 p-3 text-destructive">
                        <CircleAlert className="size-6"/>
                    </div>
                    <p className="text-sm font-medium">
                        {sessionError ? "Please verify your account." : "Couldn't load your profile."}
                    </p>
                    <Button variant="outline" className="h-11 rounded-xl px-5"
                        disabled={retrying || profile.isFetching} onClick={async()=>{
                            if(retrying || profile.isFetching) return;
                            setRetrying(true);
                            try{
                                if(sessionError){
                                    await refreshSession();
                                    await client.refetchQueries({queryKey: ["profiles", "me", userId], exact: true, type: "active"});
                                }else{
                                    await profile.refetch();
                                }
                            }catch(error){
                                console.warn("Could not retry profile check.", error);
                            }finally{
                                setRetrying(false);
                            }
                        }}>
                        <RefreshCw className={retrying || profile.isFetching ? "size-4 motion-safe:animate-spin" : "size-4"}/>
                        {retrying || profile.isFetching ? "Retrying..." : "Retry"}
                    </Button>
                </Card>
            </div>
        );
    }

    const valid = username.trim().length <= 30 &&
        /^[a-z0-9_]+(?:\.[a-z0-9_]+)*$/.test(username.trim());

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

    const response = isAxiosError(createProfile.error) ? createProfile.error.response : undefined;
    const usernameTaken = response?.data?.code === "USERNAME_TAKEN";

    const errorMessage = usernameTaken ? "That username is taken."
        : response?.status === 429 ? "Too many requests. Wait a moment before trying again."
        : response?.status === 503 ? "Profile setup is temporarily unavailable. Please try again shortly."
        : "Could not create your profile. Please try again.";

    return (
        <div className="mx-auto w-full max-w-md px-3 py-8 sm:px-4 sm:py-12">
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

                <form onSubmit={handleSubmit} aria-busy={createProfile.isPending}>
                    <CardContent className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label htmlFor="username"
                                className="text-sm font-medium"
                            >
                                Username
                            </label>

                            <span className="text-xs tabular-nums text-muted-foreground">
                                {username.length}/30
                            </span>
                        </div>

                        <div className="relative">
                            <AtSign className="absolute left-3 top-1/2
                                size-4 -translate-y-1/2 text-muted-foreground" />

                            <Input id="username" placeholder="username"
                                className="h-11 rounded-xl pl-9 text-base" value={username}
                                required maxLength={30}
                                autoComplete="username" autoCapitalize="none" spellCheck={false}
                                aria-describedby="username-hint"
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

                        <p id="username-hint" className="text-xs text-muted-foreground">
                            Use lowercase letters, numbers and underscores. Single periods are allowed between characters.
                        </p>

                        {username && !valid && (
                            <p className="text-sm text-destructive">
                                Invalid username format.
                            </p>
                        )}

                        {createProfile.isError && (
                            <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                                {errorMessage}
                            </p>
                        )}
                    </CardContent>

                    <CardFooter className="mt-6 flex-col gap-3">
                        <Button
                            type="submit"
                            className="h-11 w-full rounded-xl"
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