import { DefaultButton, Modal } from "@fluentui/react";
import classNames from "classnames";
import * as React from "react";
import { useDispatch, useSelector } from "react-redux";

import MetadataList from "./MetadataList";
import Pagination from "./Pagination";
import useThumbnailPath from "./useThumbnailPath";
import { PrimaryButton, TertiaryButton, TransparentIconButton } from "../Buttons";
import ThumbnailConfigPopup from "../ThumbnailConfigPopup";
import Tooltip from "../Tooltip";
import { ROOT_ELEMENT_ID } from "../../App";
import FileThumbnail from "../../components/FileThumbnail";
import FileDetail from "../../entity/FileDetail";
import type { ThumbnailConfig } from "../../entity/FileDetail/RenderZarrThumbnailURL";
import Tutorial from "../../entity/Tutorial";
import useDebounce from "../../hooks/useDebounce";
import useDownloadFiles from "../../hooks/useDownloadFiles";
import useOpenWithMenuItems from "../../hooks/useOpenWithMenuItems";
import useTruncatedString from "../../hooks/useTruncatedString";
import { DATA_SOURCE_COLUMN } from "../../services/DatabaseService";
import { interaction, selection } from "../../state";

import styles from "./FileDetails.module.css";

interface Props {
    className?: string;
    fileDetails: FileDetail | undefined;
    isLoading?: boolean;
    onClose?: () => void;
}

const FILE_DETAILS_PANE_ID = "file-details-pane";
const FILE_DETAILS_WIDTH_ATTRIBUTE = "--file-details-width";

function resizeHandleOnMouseDown(mouseDownEvent: React.MouseEvent<HTMLDivElement>) {
    const rootElement: HTMLElement | null = document.getElementById(ROOT_ELEMENT_ID);
    const fileDetailsPane: HTMLElement | null = document.getElementById(FILE_DETAILS_PANE_ID);
    // This _should_ always be true, but is otherwise not a huge deal
    if (rootElement && fileDetailsPane) {
        fileDetailsPane.classList.remove(styles.expandableTransition);

        const startingWidth = fileDetailsPane.offsetWidth;
        const startingPageX = mouseDownEvent.pageX;

        const resizeHandleRootOnMouseMove = (mouseMoveEvent: MouseEvent) => {
            mouseMoveEvent.preventDefault();
            const newWidth = startingWidth + (startingPageX - mouseMoveEvent.pageX);

            if (mouseMoveEvent.buttons === 1 && newWidth >= 175) {
                // If primary button (left-click) is still pressed and newWidth is still greater
                // than the minimum width we want for the pane
                rootElement.style.setProperty(FILE_DETAILS_WIDTH_ATTRIBUTE, `${newWidth}px`);
            } else {
                // Remove this listener if user releases the primary button
                rootElement.removeEventListener("mousemove", resizeHandleRootOnMouseMove);
                fileDetailsPane.classList.add(styles.expandableTransition);
            }
        };

        rootElement.addEventListener("mousemove", resizeHandleRootOnMouseMove);
    } else {
        console.log(`"${ROOT_ELEMENT_ID}" element or "${FILE_DETAILS_PANE_ID}" element not found`);
    }
}

function resizeHandleDoubleClick() {
    const rootElement: HTMLElement | null = document.getElementById(ROOT_ELEMENT_ID);
    const fileDetailsPane: HTMLElement | null = document.getElementById(FILE_DETAILS_PANE_ID);

    if (rootElement && fileDetailsPane) {
        // Return details pane width to the default (20%)
        fileDetailsPane.classList.add(styles.expandableTransition);
        rootElement.style.setProperty(FILE_DETAILS_WIDTH_ATTRIBUTE, "20%");
    } else {
        console.log(`"${ROOT_ELEMENT_ID}" element or "${FILE_DETAILS_PANE_ID}" element not found`);
    }
}

/**
 * Displays details of selected file(s).
 */
export default function FileDetails(props: Props) {
    const dispatch = useDispatch();
    const hasProvenanceSource = useSelector(selection.selectors.hasProvenanceSource);
    const markdownSources = useSelector(selection.selectors.getDatasetSourcesFromMarkdown);

    const openWithMenuItems = useOpenWithMenuItems(props.fileDetails);
    const truncatedFileName = useTruncatedString(props.fileDetails?.name || "", 30);

    const thumbnailConfig = useSelector(selection.selectors.getThumbnailConfig);
    const debouncedThumbnailConfig = useDebounce(thumbnailConfig, 500);
    const setThumbnailConfig = (newConfig: ThumbnailConfig) => {
        dispatch(selection.actions.setThumbnailConfig(newConfig));
    };
    const { isThumbnailLoading, thumbnailPath, zarrInfo } = useThumbnailPath(
        props.fileDetails,
        debouncedThumbnailConfig
    );

    const { isDownloadDisabled, disabledDownloadReason, onDownload } = useDownloadFiles(
        props.fileDetails
    );
    const [isFullscreenThumbnail, setIsFullscreenThumbnail] = React.useState(false);
    const isThumbnailClickable = !!thumbnailPath && !isThumbnailLoading;

    // Display info about the data source for the selected file if either:
    // - The query is using two or more combined data sources (database will have added a "Data source" field to each file)
    // - The data comes from a markdown file that provides additional dataset info
    const markdownSource = markdownSources?.dataSource;
    const rowSource = props.fileDetails?.getAnnotation(DATA_SOURCE_COLUMN)?.[0]?.toString();
    const dataSourceName = rowSource || markdownSource?.name;
    const hasDatasetInfo = !!markdownSource && (!rowSource || rowSource === markdownSource.name);

    return (
        <div
            className={classNames(styles.root, styles.expandableTransition, props.className)}
            id={FILE_DETAILS_PANE_ID}
        >
            <div
                className={styles.resizeHandle}
                onMouseDown={(e) => resizeHandleOnMouseDown(e)}
                onDoubleClick={resizeHandleDoubleClick}
            >
                <div />
            </div>
            <div className={styles.overflowContainer}>
                {props.fileDetails && (
                    <>
                        <div className={styles.header}>
                            <div className={styles.leftAlign}>
                                <Pagination className={styles.pagination} />
                            </div>
                            {/* spacing component */}
                            <div className={styles.gutter}></div>
                            <div className={styles.buttonRow}>
                                <div>
                                    {hasProvenanceSource && (
                                        <DefaultButton
                                            className={styles.simpleButton}
                                            onClick={() =>
                                                dispatch(
                                                    selection.actions.changeProvenanceOriginId(
                                                        props.fileDetails?.uid
                                                    )
                                                )
                                            }
                                        >
                                            View relationship diagram
                                        </DefaultButton>
                                    )}
                                </div>
                                <div>
                                    <Tooltip content={disabledDownloadReason}>
                                        <TertiaryButton
                                            className={styles.tertiaryButton}
                                            disabled={isDownloadDisabled}
                                            iconName="Download"
                                            id="download-file-button"
                                            title={`Download file ${truncatedFileName} to local system`}
                                            onClick={onDownload}
                                        />
                                    </Tooltip>
                                    <PrimaryButton
                                        id={Tutorial.OPEN_WITH_ID}
                                        className={styles.openWithButton}
                                        iconName="ChevronDownMed"
                                        text="Open with"
                                        title="Open file by selected method"
                                        menuItems={openWithMenuItems}
                                    />
                                    {props.onClose && (
                                        <TransparentIconButton
                                            className={styles.clearButton}
                                            iconName="Clear"
                                            onClick={props.onClose}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                        <p className={styles.fileName}>{props.fileDetails.name}</p>
                        <div className={styles.thumbnailConfigContainer}>
                            <div
                                className={classNames(styles.thumbnailContainer, {
                                    [styles.thumbnailContainerClickable]: isThumbnailClickable,
                                })}
                                onClick={() =>
                                    isThumbnailClickable && setIsFullscreenThumbnail(true)
                                }
                                onKeyDown={(e) => {
                                    if (
                                        (e.key === "Enter" || e.key === " ") &&
                                        isThumbnailClickable
                                    ) {
                                        e.preventDefault();
                                        setIsFullscreenThumbnail(true);
                                    }
                                }}
                                role={isThumbnailClickable ? "button" : undefined}
                                tabIndex={isThumbnailClickable ? 0 : undefined}
                                title={isThumbnailClickable ? "Click to enlarge" : undefined}
                            >
                                <FileThumbnail
                                    className={styles.thumbnail}
                                    width="100%"
                                    uri={thumbnailPath}
                                    loading={isThumbnailLoading}
                                />
                            </div>
                            <div className={styles.thumbnailConfigPopupContainer}>
                                {zarrInfo && (
                                    <ThumbnailConfigPopup
                                        renderButton={(onClick) => {
                                            return (
                                                <TransparentIconButton
                                                    iconName="Settings"
                                                    label="Global Zarr thumbnail settings"
                                                    onClick={onClick}
                                                    title="Global Zarr thumbnail settings"
                                                ></TransparentIconButton>
                                            );
                                        }}
                                        thumbnailConfig={thumbnailConfig}
                                        setThumbnailConfig={setThumbnailConfig}
                                        zarrInfo={zarrInfo}
                                    />
                                )}
                            </div>
                            <Modal
                                isOpen={isFullscreenThumbnail}
                                onDismiss={() => setIsFullscreenThumbnail(false)}
                                containerClassName={styles.fullscreenModalContainer}
                                overlay={{ className: styles.fullscreenOverlay }}
                                isBlocking={false}
                            >
                                <img
                                    alt={props.fileDetails?.name}
                                    className={styles.fullscreenImage}
                                    src={thumbnailPath}
                                    tabIndex={0}
                                    onClick={() => setIsFullscreenThumbnail(false)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setIsFullscreenThumbnail(false);
                                        }
                                    }}
                                />
                            </Modal>
                        </div>
                        {dataSourceName && (
                            <div className={styles.dataSourceInfo}>
                                <div className={styles.dataSourceKey}>
                                    Data source
                                    {hasDatasetInfo && (
                                        <TransparentIconButton
                                            iconName="Info"
                                            title="Show dataset info panel"
                                            label="Show dataset info panel"
                                            onClick={() =>
                                                dispatch(
                                                    interaction.actions.showDatasetDetailsPanel()
                                                )
                                            }
                                        />
                                    )}
                                </div>
                                <div className={styles.dataSourceValue}>{dataSourceName}</div>
                            </div>
                        )}
                        <MetadataList file={props.fileDetails} isLoading={!!props.isLoading} />
                    </>
                )}
            </div>
        </div>
    );
}
