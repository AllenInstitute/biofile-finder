import * as React from "react";
import { useSelector } from "react-redux";

import { interaction } from "../../state";

export interface UserValidation {
    userId: string;
    error?: string;
    setUserId: (value: string) => void;
    onBlur: () => Promise<void>;
    validate: () => Promise<boolean>;
}

/**
 * Custom React hook for validating usernames from MMS.
 *
 * Returns the user ID, any error messages, and handlers for the user ID.
 * Intended to be used with an input field; automatically checks validity of the
 * entered ID on blur, but also provides a `validate` method to force a check
 * and show an error for empty values if field is required.
 */
export default function useUserValidation(required = true): UserValidation {
    const pipelineService = useSelector(interaction.selectors.getPipelineService);

    const [userId, setUserIdState] = React.useState<string>("");
    const [error, setError] = React.useState<string | undefined>();
    const [validated, setValidated] = React.useState(false);
    const trimmedUserId = userId.trim();

    const setUserId = React.useCallback((value: string) => {
        setUserIdState(value);
        setError(undefined);
        setValidated(false);
    }, []);

    const checkId = React.useCallback(
        async (id: string) => {
            try {
                const valid = await pipelineService.validateUser(id);
                setValidated(valid);
                if (valid) {
                    setError(undefined);
                } else {
                    setError("User not found in Active Directory.");
                }
                return valid;
            } catch {
                setError("Unable to validate user. Please try again.");
                setValidated(false);
                return false;
            }
        },
        [pipelineService]
    );

    // Run the ID check only when user exits the input field & value is present
    const onBlur = React.useCallback(async () => {
        if (!trimmedUserId) return;
        await checkId(trimmedUserId);
    }, [trimmedUserId, checkId]);

    // Run the ID check and handle input errors if field is required
    const validate = React.useCallback(async (): Promise<boolean> => {
        if (!trimmedUserId) {
            if (required) setError("This field is required.");
            return false;
        }
        if (validated) return true;
        return checkId(trimmedUserId);
    }, [trimmedUserId, checkId, required, validated]);

    return { userId, error, setUserId, onBlur, validate };
}
