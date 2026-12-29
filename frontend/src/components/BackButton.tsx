import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";

export function BackButton(){

    const navigate = useNavigate();

    function handleBack(){
        if(window.history.state?.idx > 0){
            navigate(-1);
        }else{
            navigate("/", {replace: true});
        }
    }

    return (
        <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="group h-11 gap-2 rounded-full px-4 text-muted-foreground hover:text-primary"
        >
            <ArrowLeft className="size-4 motion-safe:transition-transform motion-safe:group-hover:-translate-x-0.5"/>
            Back
        </Button>
    );
}