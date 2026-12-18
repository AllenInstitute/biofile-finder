import {
    ANNOTATIONS_SETTLED,
    RECEIVE_ANNOTATIONS,
    RECEIVE_DATA_SOURCES,
    RECEIVE_DATASET_MANIFEST,
    RECEIVE_EDGE_DEFINITIONS,
    RECEIVE_PASSWORD_MAPPING,
    ReceiveEdgeDefinitions,
} from "./actions";
import { CHANGE_DATA_SOURCES, CHANGE_SOURCE_METADATA } from "../selection/actions";
import Annotation from "../../entity/Annotation";
import { EdgeDefinition } from "../../entity/Graph";
import { DataSource } from "../../services/DataSourceService";
import { makeReducer } from "../../util/redux-utils";

export interface MetadataStateBranch {
    annotations: Annotation[];
    dataSources: DataSource[];
    datasetManifestSource?: DataSource;
    edgeDefinitions: EdgeDefinition[];
    isLoadingAnnotations: boolean;
    passwordToProgramMap?: Record<string, string>;
}

export const initialState = {
    annotations: [],
    dataSources: [],
    datasetManifestSource: undefined,
    edgeDefinitions: [],
    isLoadingAnnotations: false,
};

export default makeReducer<MetadataStateBranch>(
    {
        [RECEIVE_ANNOTATIONS]: (state, action) => ({
            ...state,
            annotations: action.payload,
        }),
        // Always followed by a request for annotations
        [CHANGE_SOURCE_METADATA]: (state) => ({
            ...state,
            isLoadingAnnotations: true,
        }),
        [ANNOTATIONS_SETTLED]: (state) => ({
            ...state,
            isLoadingAnnotations: false,
        }),
        [CHANGE_DATA_SOURCES]: (state) => ({
            ...state,
            annotations: [],
        }),
        [RECEIVE_DATA_SOURCES]: (state, action) => ({
            ...state,
            dataSources: action.payload,
        }),
        [RECEIVE_DATASET_MANIFEST]: (state, action) => ({
            ...state,
            datasetManifestSource: action.payload,
        }),
        [RECEIVE_EDGE_DEFINITIONS]: (state, action: ReceiveEdgeDefinitions) => ({
            ...state,
            edgeDefinitions: action.payload,
        }),
        [RECEIVE_PASSWORD_MAPPING]: (state, action) => ({
            ...state,
            passwordToProgramMap: action.payload,
        }),
    },
    initialState
);
