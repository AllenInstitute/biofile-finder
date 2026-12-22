import { DirectionalHint, IContextualMenuItem } from "@fluentui/react";
import classNames from "classnames";
import * as React from "react";

import BaseButton from "./BaseButton";

import styles from "./PrimaryButton.module.css";

interface Props {
    className?: string;
    disabled?: boolean;
    iconName?: string;
    iconPosition?: "before" | "after";
    id?: string;
    menuDirection?: DirectionalHint;
    menuIconName?: string;
    menuItems?: IContextualMenuItem[];
    onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
    text?: string;
    title?: string;
}

/**
 * Component styled for primary interactions in the app (ex. Download)
 */
export default function PrimaryButton(props: Props) {
    return (
        <BaseButton
            className={classNames(props.className, styles.button, {
                [styles.disabled]: props.disabled,
            })}
            disabled={props.disabled}
            iconName={props.iconName}
            iconPosition={props.iconPosition}
            id={props.id}
            menuDirection={props.menuDirection}
            menuIconName={props.menuIconName}
            menuItems={props.menuItems}
            onClick={props.onClick}
            text={props.text}
            title={props.title}
        />
    );
}
