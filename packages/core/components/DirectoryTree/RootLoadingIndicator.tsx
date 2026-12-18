import { ProgressIndicator } from "@fluentui/react";
import classNames from "classnames";
import * as React from "react";

import styles from "./RootLoadingIndicator.module.css";

interface LoadingIndicatorProps {
    visible: boolean;
}

export default function RootLoadingIndicator({ visible }: LoadingIndicatorProps) {
    return (
        <div
            className={classNames(styles.loadingIndicator, { [styles.hidden]: !visible })}
            data-testid={"root-loading-indicator"}
        >
            <ProgressIndicator
                className={classNames(styles.progressBar, styles.indeterminateProgressBar)}
                barHeight={6}
                description="Loading data..."
                progressHidden={!visible}
                styles={{
                    progressBar: { width: "100%" },
                }}
            />
        </div>
    );
}
