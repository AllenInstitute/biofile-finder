import { fireEvent, render } from "@testing-library/react";
import { expect } from "chai";
import * as React from "react";
import { Provider } from "react-redux";

import FileDetails from "..";
import { Environment } from "../../../constants";
import FileDetail from "../../../entity/FileDetail";
import { DATA_SOURCE_COLUMN } from "../../../services/DatabaseService";
import { initialState } from "../../../state";
import { configureMockStore, mergeState } from "../../../util/redux-utils";

describe("<FileDetails />", () => {
    const makeStore = (overrides = {}) =>
        configureMockStore({ state: mergeState(initialState, overrides) }).store;

    const makeFile = (overrides: Record<string, unknown> = {}) =>
        new FileDetail(
            {
                file_path: "path/to/testFile.zarr",
                file_id: "abc123",
                file_name: "testFile.zarr",
                file_size: 0,
                uploaded: "01/01/01",
                annotations: [],
                ...overrides,
            },
            Environment.TEST
        );

    it("renders the file name", async () => {
        const { findByText } = render(
            <Provider store={makeStore()}>
                <FileDetails fileDetails={makeFile()} />
            </Provider>
        );
        expect(await findByText("testFile.zarr")).to.exist;
    });

    it("renders a close button when onClose is provided", async () => {
        const { findByRole } = render(
            <Provider store={makeStore()}>
                <FileDetails fileDetails={makeFile()} onClose={() => undefined} />
            </Provider>
        );
        // TransparentIconButton(iconName="Clear") renders an IconButton with aria-label="Clear"
        expect(await findByRole("button", { name: "Clear" })).to.exist;
    });

    it("renders nothing interactive when file is undefined", () => {
        const { container } = render(
            <Provider store={makeStore()}>
                <FileDetails fileDetails={undefined} />
            </Provider>
        );
        expect(container.querySelector("#download-file-button")).to.be.null;
    });

    it("should allow zarr downloads even when size is unknown", async () => {
        // Arrange
        const { store } = configureMockStore({
            state: mergeState(initialState, {
                interaction: {
                    isOnWeb: true,
                },
            }),
        });

        const fileDetails = new FileDetail(
            {
                file_path: "path/to/testFile.zarr",
                file_id: "abc123",
                file_name: "testFile.zarr",
                uploaded: "01/01/01",
                annotations: [],
            },
            Environment.TEST
        );

        // Act
        const { findByText, getByTestId, queryByText } = render(
            <Provider store={store}>
                <FileDetails fileDetails={fileDetails} />
            </Provider>
        );
        // Assert
        const tooltip = await findByText(/^Download file.*to local system$/);
        expect(tooltip).to.exist;
        expect(getByTestId(/download-file-button/).closest("button")?.disabled).to.be.false;
        expect(queryByText(/^File.*exceeds maximum download size/)).to.not.exist;
    });

    it("should allow zarr downloads even when size is known", async () => {
        // Arrange
        const { store } = configureMockStore({
            state: mergeState(initialState, {
                interaction: {
                    isOnWeb: true,
                },
            }),
        });

        // Act
        const { findByText, getByTestId, queryByText } = render(
            <Provider store={store}>
                <FileDetails fileDetails={makeFile()} />
            </Provider>
        );
        // Assert
        const tooltip = await findByText(/^Download file.*to local system$/);
        expect(tooltip).to.exist;
        expect(getByTestId(/download-file-button/).closest("button")?.disabled).to.be.false;
        expect(queryByText(/^File.*exceeds maximum download size/)).to.not.exist;
    });

    it("should show fullscreen image when thumbnail is clicked", async () => {
        // Arrange
        const { store } = configureMockStore({ state: initialState });
        const thumbnailUrl = "https://example.com/thumbnail.png";

        // Act
        const { findByRole, queryByAltText } = render(
            <Provider store={store}>
                <FileDetails fileDetails={makeFile({ thumbnail: thumbnailUrl })} />
            </Provider>
        );

        // The fullscreen image should not be visible initially
        expect(queryByAltText("testFile.zarr")).to.not.exist;

        // Click the thumbnail container button to enlarge
        const thumbnailButton = await findByRole("button", { name: /click to enlarge/i });
        fireEvent.click(thumbnailButton);

        // The fullscreen image should now be visible
        const fullscreenImg = await findByRole("img", { name: "testFile.zarr" });
        expect(fullscreenImg).to.exist;
        expect(fullscreenImg.getAttribute("src")).to.equal(thumbnailUrl);
    });

    it("displays current file's data source when querying multiple combined sources", () => {
        // Arrange
        const dataSourceAnnotation = {
            name: DATA_SOURCE_COLUMN,
            values: ["example-data.csv"],
        };

        // Act
        const { getByText, queryByRole } = render(
            <Provider store={makeStore()}>
                <FileDetails fileDetails={makeFile({ annotations: [dataSourceAnnotation] })} />
            </Provider>
        );

        // Assert
        expect(getByText(DATA_SOURCE_COLUMN)).to.exist;
        expect(getByText(dataSourceAnnotation.values[0] as string)).to.exist;
        expect(queryByRole("button", { name: "Show dataset info panel" })).to.not.exist;
    });

    it("renders a button for viewing dataset info when file has a description source", () => {
        // Arrange
        const mockSourceName = "example-data.csv";
        const store = makeStore({
            selection: {
                datasetDescriptionSource: "mock-markdown.md",
            },
            interaction: {
                platformDependentServices: {
                    databaseService: {
                        getDatasetDescriptionSources: () => {
                            return {
                                dataSource: { name: mockSourceName },
                            };
                        },
                    },
                },
            },
        });

        // Act
        const { getByText, queryByRole } = render(
            <Provider store={store}>
                <FileDetails fileDetails={makeFile()} />
            </Provider>
        );

        // Assert
        expect(getByText(DATA_SOURCE_COLUMN)).to.exist;
        expect(getByText(mockSourceName)).to.exist;
        expect(queryByRole("button", { name: "Show dataset info panel" })).to.exist;
    });

    it("does not render dataset info button when current file has different source", () => {
        // Arrange
        const actualSourceName = "actual-source.csv";
        const markdownSourceName = "markdown-source.csv";
        const dataSourceAnnotation = {
            name: DATA_SOURCE_COLUMN,
            values: [actualSourceName],
        };
        const store = makeStore({
            selection: {
                datasetDescriptionSource: "mock-markdown.md",
            },
            interaction: {
                platformDependentServices: {
                    databaseService: {
                        getDatasetDescriptionSources: () => {
                            return {
                                dataSource: { name: markdownSourceName },
                            };
                        },
                    },
                },
            },
        });

        // Act
        const { getByText, queryByText, queryByRole } = render(
            <Provider store={store}>
                <FileDetails fileDetails={makeFile({ annotations: [dataSourceAnnotation] })} />
            </Provider>
        );

        // Assert
        expect(getByText(DATA_SOURCE_COLUMN)).to.exist;
        expect(queryByText(markdownSourceName)).to.not.exist;
        expect(getByText(actualSourceName)).to.exist;
        expect(queryByRole("button", { name: "Show dataset info panel" })).to.not.exist;
    });
});
