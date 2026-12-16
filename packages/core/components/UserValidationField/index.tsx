import { TextField } from "@fluentui/react";
import classNames from "classnames";
import * as React from "react";

import { UserValidation } from "./useUserValidation";

import styles from "./UserValidation.module.css";

interface UserValidationProps {
    className?: string;
    userValidation: UserValidation;
    required?: boolean;
}

export default function UserValidationField(props: UserValidationProps) {
    const { userId, error, setUserId, onBlur } = props.userValidation;

    return (
        <div className={classNames([styles.wrapper, props.className])}>
            <TextField
                className={styles.textField}
                type="text"
                value={userId}
                label="User"
                onChange={(_, v) => setUserId(v ?? "")}
                onBlur={onBlur}
                placeholder="Enter your user ID (ex. first.last)"
                required={props.required}
                aria-required={props.required}
            />
            {error && <div className={styles.error}>{error}</div>}
        </div>
    );
}
