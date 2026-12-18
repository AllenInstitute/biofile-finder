import { render } from "@testing-library/react";
import { expect } from "chai";
import { noop } from "lodash";
import * as React from "react";
import { Provider } from "react-redux";
import { createSandbox } from "sinon";

import FileList from "..";
import Annotation from "../../../entity/Annotation";
import { AnnotationType } from "../../../entity/AnnotationFormatter";
import FileSet from "../../../entity/FileSet";
import HttpFileService from "../../../services/FileService/HttpFileService";
import { initialState, metadata, reducer, reduxLogics } from "../../../state";
import { configureMockStore, mergeState } from "../../../util/redux-utils";

const FILE_NAME_ANNOTATION = new Annotation({
    annotationDisplayName: "File Name",
    annotationName: "file_name",
    description: "",
    type: AnnotationType.STRING,
});

describe("<FileList />", () => {
    it("Calls getCountOfMatchingFiles() on mount and properly updates state afterwards", async () => {
        const state = mergeState(initialState, {
            metadata: { annotations: [FILE_NAME_ANNOTATION] },
        });
        const { store } = configureMockStore({ state });

        const sandbox = createSandbox();
        const fileService = new HttpFileService();
        sandbox.replace(fileService, "getCountOfMatchingFiles", () => {
            return { promise: Promise.resolve(999) };
        });
        const fileSet = new FileSet({ fileService });

        const { findByText, queryByText } = render(
            <Provider store={store}>
                <FileList fileSet={fileSet} isRoot={false} sortOrder={4} dispatch={noop} />
            </Provider>
        );

        // This should be present on the initial render and get replaced when the query returns
        expect(queryByText("Counting files...")).to.exist;

        // Wait for the fileService call to return, then check for updated list length display
        await findByText("999 files");
        expect(queryByText("Counting files...")).to.not.exist;
    });

    it("displays 'No files match your query' when no files found", async () => {
        // Arrange
        const state = mergeState(initialState, {
            metadata: { annotations: [FILE_NAME_ANNOTATION] },
        });
        const { store } = configureMockStore({ state });

        const sandbox = createSandbox();
        const fileService = new HttpFileService();
        sandbox.replace(fileService, "getCountOfMatchingFiles", () => {
            return { promise: Promise.resolve(0) };
        });
        const fileSet = new FileSet({ fileService });

        const { findByText, queryByText } = render(
            <Provider store={store}>
                <FileList fileSet={fileSet} isRoot={false} sortOrder={4} dispatch={noop} />
            </Provider>
        );

        // Act
        // This should be present on the initial render and get replaced when the query returns
        expect(queryByText("Counting files...")).to.exist;

        // Wait for the fileService call to return, then check for updated list length display
        await findByText("No files match your query");

        // Assert
        expect(queryByText("Counting files...")).to.not.exist;
    });

    it("displays 'No columns selected' when no columns are displayed", async () => {
        // Arrange: initialState has no columns selected
        const state = mergeState(initialState, {
            metadata: { annotations: [FILE_NAME_ANNOTATION] },
        });
        const { store } = configureMockStore({ state });

        const sandbox = createSandbox();
        const fileService = new HttpFileService();
        sandbox.replace(fileService, "getCountOfMatchingFiles", () => {
            return { promise: Promise.resolve(999) };
        });
        const fileSet = new FileSet({ fileService });

        // Act
        const { findByText, queryByText } = render(
            <Provider store={store}>
                <FileList fileSet={fileSet} isRoot={false} sortOrder={4} dispatch={noop} />
            </Provider>
        );

        // Assert
        await findByText("No columns selected");
        expect(queryByText("Select at least one column above to display the file list.")).to.exist;
        expect(queryByText("Click here to select columns")).to.exist;
    });

    describe("while columns may still be on their way", () => {
        const renderWithState = (stateOverrides: Record<string, unknown>) => {
            const state = mergeState(initialState, stateOverrides);
            const { store } = configureMockStore({ state });
            const sandbox = createSandbox();
            const fileService = new HttpFileService();
            sandbox.replace(fileService, "getCountOfMatchingFiles", () => {
                return { promise: Promise.resolve(999) };
            });
            const fileSet = new FileSet({ fileService });
            return render(
                <Provider store={store}>
                    <FileList fileSet={fileSet} isRoot={false} sortOrder={4} dispatch={noop} />
                </Provider>
            );
        };

        it("does not claim no columns are selected while a data source loads", async () => {
            const { findByText, queryByText } = renderWithState({
                metadata: { annotations: [FILE_NAME_ANNOTATION] },
                selection: { isLoadingDataSource: true },
            });

            await findByText("999 files");
            expect(queryByText("No columns selected")).to.not.exist;
        });

        it("does not claim no columns are selected while annotations load", async () => {
            const { findByText, queryByText } = renderWithState({
                metadata: { annotations: [], isLoadingAnnotations: true },
            });

            await findByText("Counting files...");
            expect(queryByText("No columns selected")).to.not.exist;
        });

        it("says no columns are selected once nothing is loading, even without annotations", async () => {
            // e.g. fetching annotations failed
            const { findByText } = renderWithState({
                metadata: { annotations: [], isLoadingAnnotations: false },
                selection: { isLoadingDataSource: false },
            });

            await findByText("No columns selected");
        });
    });

    it("waits for annotations to load before fetching files", async () => {
        // arrange
        const { store, logicMiddleware } = configureMockStore({
            state: initialState,
            reducer,
            logics: reduxLogics,
        });
        const sandbox = createSandbox();
        const getCountSpy = sandbox.spy();
        const fileService = new HttpFileService();
        sandbox.replace(fileService, "getCountOfMatchingFiles", () => {
            getCountSpy();
            return { promise: Promise.resolve(0) };
        });
        const fileSet = new FileSet({ fileService });

        const { getByText } = render(
            <Provider store={store}>
                <FileList fileSet={fileSet} isRoot={false} sortOrder={4} dispatch={noop} />
            </Provider>
        );

        // pre-check
        expect(getCountSpy.called).to.equal(false);
        expect(() => getByText("Counting files...")).not.to.throw();

        // act
        store.dispatch(metadata.actions.receiveAnnotations([FILE_NAME_ANNOTATION]));
        await logicMiddleware.whenComplete();

        // assert
        expect(getCountSpy.called).to.equal(true);
        expect(() => getByText("Counting files...")).to.throw;
    });
});
