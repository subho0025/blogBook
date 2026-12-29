import { useUpdateProfile } from "@/hooks/useProfiles";
import { useState, type SubmitEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { CircleAlert, Loader2, Pencil } from "lucide-react";
import { Textarea } from "./ui/textarea";

interface EditProfileProps {
    currentBio: string | null;
    userId: string;
}

export function EditProfile({currentBio, userId}: EditProfileProps){

    const [open, setOpen] = useState(false);
    const [bio, setBio] = useState("");

    const updateProfile = useUpdateProfile();

    const bioLength = bio.trim().length;
    const unchanged = bio.trim()===(currentBio ?? "").trim();
    const invalid = (bioLength > 160);

    function handleOpenChange(nextOpen: boolean){
        if(updateProfile.isPending) return;

        if(nextOpen){
            setBio(currentBio ?? "");
            updateProfile.reset();
        }

        setOpen(nextOpen);
    }

    function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();

        if(unchanged || invalid || updateProfile.isPending) return;

        updateProfile.mutate({
            bio: bio.trim(),
            expectedUserId: userId
        },{
            onSuccess: ()=>setOpen(false)
        });
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger render={
                <Button variant="outline" className="w-full rounded-full px-5 sm:w-auto h-11" />
            }>
                <Pencil className="size-4" />
                Edit Profile
            </DialogTrigger>

            <DialogContent showCloseButton={false}
                className="max-h-[90dvh] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-md"
            >
                <DialogHeader className="px-5 pt-5 pb-4 text-left sm:px-6 sm:pt-6">
                    <DialogTitle className="text-xl font-semibold">
                        Edit profile
                    </DialogTitle>

                    <DialogDescription>
                        Tell others a little about yourself.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-3 px-5 pb-5 sm:px-6">

                        <div className="flex items-center justify-between">
                            <label htmlFor="bio" className="text-sm font-medium">
                                Bio
                            </label>

                            <span id="bio-counter"
                                className={`text-xs tabular-nums ${
                                    invalid ? "text-destructive" : "text-muted-foreground"
                                }`}
                            >
                                {bioLength}/160
                            </span>
                        </div>

                        <Textarea
                            id="bio"
                            aria-describedby={invalid ? "bio-counter bio-error" : "bio-counter"}
                            aria-invalid={invalid}
                            value={bio}
                            onChange={event=>{
                                setBio(event.target.value);

                                if(updateProfile.isError){
                                    updateProfile.reset();
                                }
                            }}
                            disabled={updateProfile.isPending}
                            placeholder="Let the world know about you..."
                            className="min-h-28 max-h-[40dvh] resize-y rounded-xl border-border/80 bg-background p-3 text-base leading-relaxed sm:min-h-32 sm:text-sm"
                        />

                        {invalid && (
                            <p id="bio-error" role="alert" className="text-xs text-destructive">
                                Remove {bioLength - 160} more {bioLength === 161 ? "character" : "characters"} to save.
                            </p>
                        )}

                        {currentBio?.trim() && !bioLength && (
                            <p role="status" className="text-sm text-muted-foreground">
                                Saving will remove your bio.
                            </p>
                        )}

                        {updateProfile.isError && (
                            <div role="alert" className="flex items-center gap-2 rounded-lg bg-destructive/5 p-3 text-sm text-destructive">
                                <CircleAlert className="size-4 shrink-0" />
                                Couldn't update your profile. Please try again.
                            </div>
                        )}

                    </div>

                    <DialogFooter className="m-0 gap-2 rounded-none border-t
                        border-border/60 bg-muted/20 px-5 py-4 sm:px-6">

                        <Button
                            type="button"
                            variant="outline"
                            disabled={updateProfile.isPending}
                            onClick={()=>handleOpenChange(false)}
                            className="h-11 w-full rounded-xl px-5 sm:w-auto"
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={unchanged || invalid || updateProfile.isPending}
                            className="h-11 w-full rounded-xl px-5 sm:w-auto"
                        >
                            {updateProfile.isPending && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            {updateProfile.isPending ? "Saving..." : "Save changes"}
                        </Button>

                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}