import { Icon, TextField } from "@fluentui/react";
import filesize from "filesize";
import * as React from "react";
import { useDispatch, useSelector } from "react-redux";

import { ModalProps } from "..";
import BaseModal from "../BaseModal";
import { PrimaryButton, SecondaryButton } from "../../Buttons";
import StatusMessageCard from "../../StatusMessageCard";
import AnnotationName from "../../../entity/Annotation/AnnotationName";
import FileDetail from "../../../entity/FileDetail";
import FileSelection from "../../../entity/FileSelection";
import useUserValidation from "../../../hooks/useUserValidation";
import { interaction, selection } from "../../../state";
import { formatQuantityString } from "../../../util/strings";

import styles from "./CopyFileManifest.module.css";

function ResponsiveFileName({ fileName }: { fileName: string }) {
    const lastDot = fileName.lastIndexOf(".");
    const base = lastDot > 0 ? fileName.slice(0, lastDot) : fileName;
    const extension = lastDot > 0 ? fileName.slice(lastDot) : "";

    return (
        <div className={styles.fileName}>
            <span className={styles.fileNameBase}>{base}</span>
            {extension && <span className={styles.fileNameExtension}>{extension}</span>}
        </div>
    );
}

/**
 * Table component for rendering file details.
 */
function FileTable({ files, title }: { files: FileDetail[]; title: string }) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [hasScroll, setHasScroll] = React.useState(false);

    React.useEffect(() => {
        const checkScroll = () => {
            if (containerRef.current) {
                const isScrollable =
                    containerRef.current.scrollHeight > containerRef.current.clientHeight;
                setHasScroll(isScrollable);
            }
        };
        checkScroll(); // Initial check
        window.addEventListener("resize", checkScroll);
        return () => window.removeEventListener("resize", checkScroll);
    }, [files]);

    const calculateTotalSize = (files: FileDetail[]) => {
        const totalBytes = files.reduce((acc, file) => acc + (file.size || 0), 0);
        return totalBytes ? filesize(totalBytes) : "Calculating...";
    };

    // Show warning for files missing the `Program` annotation as an extra column
    // in the table + a warning message below it.
    const filesWithoutProgramAnnotation = files.reduce((acc, file) => {
        const programAnnotation = file.getAnnotation("Program");
        if (!programAnnotation || programAnnotation[0] === "None") {
            acc.add(file.id);
        }
        return acc;
    }, new Set<string>());
    const areFilesMissingProgramAnnotation = filesWithoutProgramAnnotation.size > 0;

    // Reorder files so that those missing the `Program` annotation appear first
    const orderedFiles = files.sort((file) =>
        filesWithoutProgramAnnotation.has(file.id) ? -1 : 1
    );

    return (
        <div className={styles.tableContainer}>
            <h3 className={styles.tableTitle}>{title}</h3>
            <div className={styles.tableWrapper}>
                <div
                    ref={containerRef}
                    className={`${styles.fileTableContainer} ${hasScroll ? styles.hasScroll : ""}`}
                >
                    <table className={styles.fileTable}>
                        <thead>
                            <tr>
                                {areFilesMissingProgramAnnotation && (
                                    <th className={styles.warningColumn}></th>
                                )}
                                <th className={styles.fileNameColumn}>File Name</th>
                                <th>File Size</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orderedFiles.map((file) => (
                                <tr key={file.id}>
                                    {areFilesMissingProgramAnnotation && (
                                        <td>
                                            {filesWithoutProgramAnnotation.has(file.id) ? (
                                                <Icon
                                                    iconName="WarningSolid"
                                                    aria-label="Missing Program annotation"
                                                />
                                            ) : (
                                                ""
                                            )}
                                        </td>
                                    )}
                                    <td>
                                        <ResponsiveFileName fileName={file.name} />
                                    </td>
                                    <td>{filesize(file.size || 0)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {hasScroll && <div className={styles.gradientOverlay} />}
            </div>
            <div className={styles.summary}>
                <span className={styles.totalSize}>{calculateTotalSize(files)}</span>
                <span className={styles.fileCount}>{files.length.toLocaleString()} files</span>
            </div>
            <div>
                {areFilesMissingProgramAnnotation && (
                    <StatusMessageCard type="warning">
                        {formatQuantityString(
                            filesWithoutProgramAnnotation.size,
                            "file is",
                            "files are"
                        )}{" "}
                        missing the &quot;Program&quot; annotation. Files will soon be required to
                        have this annotation before they can be be downloaded to VAST.
                    </StatusMessageCard>
                )}
            </div>
        </div>
    );
}

/**
 * Modal overlay for displaying details of selected files for NAS cache (VAST) operations.
 */
export default function CopyFileManifest({ onDismiss }: ModalProps) {
    const dispatch = useDispatch();
    const fileSelection = useSelector(
        selection.selectors.getFileSelection,
        FileSelection.selectionsAreEqual
    );
    const {
        userId,
        setUserId,
        error: userIdError,
        onBlur: onUserIdBlur,
        validate: validateUser,
    } = useUserValidation(true);
    const jssBaseUrl = useSelector(interaction.selectors.getJSSBaseUrl);

    const [fileDetails, setFileDetails] = React.useState<FileDetail[]>([]);
    const [loading, setLoading] = React.useState<boolean>(true);
    const [error, setError] = React.useState<string | null>(null);
    const [jobId, setJobId] = React.useState<string | null>(null);
    const [hasSubmitted, setSubmitted] = React.useState(false);
    const [failed, setFailed] = React.useState(false);

    React.useEffect(() => {
        async function fetchFiles() {
            try {
                const details = await fileSelection.fetchAllDetails();
                setFileDetails(details);
            } catch (err: any) {
                console.error("Error fetching file details:", err);
                setError(err.message || "Error fetching file details.");
            } finally {
                setLoading(false);
            }
        }
        fetchFiles();
    }, [fileSelection]);

    const onMove = async () => {
        if (!(await validateUser())) return;
        dispatch(
            interaction.actions.copyFiles(fileDetails, userId.trim(), {
                onSuccess: (id) => {
                    setJobId(id);
                    setSubmitted(true);
                },
                onFailure: () => {
                    setFailed(true);
                    setSubmitted(true);
                },
            })
        );
    };

    const dashboardUrl = (jobId: string) => {
        return `${jssBaseUrl}/jss/dashboard.html?jssId=${jobId}`;
    };

    const filesInLocalCache = fileDetails.filter(
        (file) => file.getFirstAnnotationValue(AnnotationName.SHOULD_BE_IN_LOCAL) === true
    );

    const filesNotInLocalCache = fileDetails.filter(
        (file) =>
            file.getFirstAnnotationValue(AnnotationName.SHOULD_BE_IN_LOCAL) === false ||
            file.getFirstAnnotationValue(AnnotationName.SHOULD_BE_IN_LOCAL) === undefined
    );

    const body = hasSubmitted ? (
        <div className={styles.bodyContainer}>
            <div className={styles.successTitle}>Cache request submitted</div>
            {jobId && (
                <>
                    <div className={styles.successJobId}>Job ID: {jobId}</div>
                    <div className={styles.successHint}>
                        You can monitor progress in the job dashboard.
                    </div>
                </>
            )}
            {failed && (
                <div>Unable to process selected files. Please check the request or try again.</div>
            )}
        </div>
    ) : (
        <div className={styles.bodyContainer}>
            {loading && (
                <div className={styles.loading}>
                    <p>Loading file details...</p>
                </div>
            )}
            {error && (
                <div className={styles.errorContainer}>
                    <h3>Error</h3>
                    <p>{error}</p>
                </div>
            )}
            {!loading && !error && (
                <>
                    <p className={styles.note}>
                        Files copied to the local storage (VAST) are stored with a 180-day
                        expiration, after which they revert to cloud-only storage. To extend the
                        expiration, reselect the files and confirm the update.
                    </p>
                    <div className={styles.inputWrapper}>
                        <TextField
                            className={styles.textField}
                            type="text"
                            value={userId}
                            label="User"
                            onChange={(_, v) => setUserId(v ?? "")}
                            onBlur={onUserIdBlur}
                            placeholder="Enter your user ID (ex. first.last)"
                            required
                            aria-required
                        />
                        {userIdError && <div className={styles.error}>{userIdError}</div>}
                    </div>
                    {filesInLocalCache.length > 0 && (
                        <FileTable
                            files={filesInLocalCache}
                            title="Files that are already on VAST: Extend expiration"
                        />
                    )}
                    {filesNotInLocalCache.length > 0 && (
                        <FileTable files={filesNotInLocalCache} title="Files to download to VAST" />
                    )}
                </>
            )}
        </div>
    );

    const footer = hasSubmitted ? (
        <div className={styles.footerButtons}>
            <SecondaryButton className={styles.cancelButton} onClick={onDismiss} text="CLOSE" />
            {jobId && (
                <PrimaryButton
                    onClick={() =>
                        window.open(dashboardUrl(jobId), "_blank", "noopener,noreferrer")
                    }
                    text="OPEN DASHBOARD"
                />
            )}
        </div>
    ) : (
        <div className={styles.footerButtons}>
            <SecondaryButton className={styles.cancelButton} onClick={onDismiss} text="CANCEL" />
            <PrimaryButton
                className={styles.confirmButton}
                disabled={loading || !!error}
                onClick={onMove}
                text="CONFIRM"
            />
        </div>
    );

    return (
        <BaseModal
            title="Copy files to local storage (VAST)"
            onDismiss={onDismiss}
            body={body}
            footer={footer}
        />
    );
}
