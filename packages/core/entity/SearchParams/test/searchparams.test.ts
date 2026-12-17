import { expect } from "chai";

import SearchParams, {
    EMPTY_QUERY_COMPONENTS,
    FileView,
    getNameFromSourceUrl,
    getResourceNameFromSourceUrl,
    SearchParamsComponents,
    Source,
} from "..";
import ColumnCoder, { Column, DEFAULT_COLUMN_WIDTH } from "../ColumnCoder";
import AnnotationName from "../../Annotation/AnnotationName";
import FileFilter, { FilterType } from "../../FileFilter";
import AnyValueFilter from "../../FileFilter/AnyValueFilter";
import FuzzyFilter from "../../FileFilter/FuzzyFilter";
import NoValueFilter from "../../FileFilter/NoValueFilter";
import FileFolder from "../../FileFolder";
import FileSort, { SortOrder } from "../../FileSort";

describe("SearchParams", () => {
    const mockSource: Source = {
        name: "Fake Collection",
    };

    const mockSourceUri = "fake-uri.test";
    const mockSourceWithUri: Source = {
        ...mockSource,
        uri: mockSourceUri,
    };

    const provenanceSourceUri = "prov-url.csv";
    const mockProvenanceSource: Source = {
        name: "Provenance source",
        uri: provenanceSourceUri,
    };

    const colDescrSourceUri = "metadata-url.csv";
    const mockColumnDescriptorSource: Source = {
        name: "Column description source",
        uri: colDescrSourceUri,
    };

    const markdownSourceUri = "dataset-descriptions.md";
    const mockMarkdownSource: Source = {
        name: "Dataset description markdown",
        uri: markdownSourceUri,
    };

    const mockOS = "Darwin";

    describe("encode", () => {
        it("encodes hierarchy, filters, open folders, and collection", () => {
            // Arrange
            const expectedAnnotationNames = ["Cell Line", "Donor Plasmid", "Lifting?"];
            const expectedFilters = [
                { name: "Cas9", value: "spCas9" },
                { name: "Donor Plasmid", value: "ACTB-mEGFP" },
            ];
            const expectedOpenFolders = [
                ["AICS-0"],
                ["AICS-0", "ACTB-mEGFP"],
                ["AICS-0", "ACTB-mEGFP", false],
                ["AICS-0", "ACTB-mEGFP", true],
            ];
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: expectedAnnotationNames,
                filters: expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                openFolders: expectedOpenFolders.map((folder) => new FileFolder(folder)),
                sortColumn: new FileSort(AnnotationName.FILE_SIZE, SortOrder.DESC),
                sources: [mockSource],
            };

            // Act
            const result = SearchParams.encode(components);

            // Assert
            expect(result).to.be.equal(
                "group=Cell+Line&group=Donor+Plasmid&group=Lifting%3F&filter=%7B%22name%22%3A%22Cas9%22%2C%22value%22%3A%22spCas9%22%2C%22type%22%3A%22default%22%7D&filter=%7B%22name%22%3A%22Donor+Plasmid%22%2C%22value%22%3A%22ACTB-mEGFP%22%2C%22type%22%3A%22default%22%7D&openFolder=%5B%22AICS-0%22%5D&openFolder=%5B%22AICS-0%22%2C%22ACTB-mEGFP%22%5D&openFolder=%5B%22AICS-0%22%2C%22ACTB-mEGFP%22%2Cfalse%5D&openFolder=%5B%22AICS-0%22%2C%22ACTB-mEGFP%22%2Ctrue%5D&source=%7B%22name%22%3A%22Fake+Collection%22%7D&sort=%7B%22annotationName%22%3A%22file_size%22%2C%22order%22%3A%22DESC%22%7D"
            );
        });

        it("encodes filters with fuzzy, include, and exclude filters applied", () => {
            // Arrange
            const expectedAnnotationNames = ["Cell Line", "Well.Dose.Solution.Name"];
            const expectedFilters = [
                {
                    name: AnnotationName.FILE_NAME,
                    value: "testname.csv",
                    "Well.Dose.Solution.Name": "testvalue",
                },
            ];
            const expectedFuzzyFilters = [
                { annotationName: AnnotationName.FILE_PATH, value: "/test/path" },
            ];
            const expectedIncludeFilters = [{ annotationName: "Cell Line" }];
            const expectedExcludeFilters = [{ annotationName: "Gene" }];

            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: expectedAnnotationNames,
                filters: [
                    ...expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                    ...expectedFuzzyFilters.map(
                        (fuzzyFilter) => new FuzzyFilter(fuzzyFilter.annotationName)
                    ),
                    ...expectedExcludeFilters.map(
                        (excludeFilter) => new NoValueFilter(excludeFilter.annotationName)
                    ),
                    ...expectedIncludeFilters.map(
                        (includeFilter) => new AnyValueFilter(includeFilter.annotationName)
                    ),
                ],
                openFolders: [],
                sortColumn: new FileSort(AnnotationName.FILE_SIZE, SortOrder.DESC),
                sources: [mockSource],
            };
            // Act
            const result = SearchParams.encode(components);

            // Assert
            expect(result).to.be.equal(
                "group=Cell+Line&group=Well.Dose.Solution.Name&filter=%7B%22name%22%3A%22file_name%22%2C%22value%22%3A%22testname.csv%22%2C%22type%22%3A%22default%22%7D&filter=%7B%22name%22%3A%22file_path%22%2C%22value%22%3A%22%22%2C%22type%22%3A%22fuzzy%22%7D&filter=%7B%22name%22%3A%22Gene%22%2C%22value%22%3A%22%22%2C%22type%22%3A%22exclude%22%7D&filter=%7B%22name%22%3A%22Cell+Line%22%2C%22value%22%3A%22%22%2C%22type%22%3A%22include%22%7D&source=%7B%22name%22%3A%22Fake+Collection%22%7D&sort=%7B%22annotationName%22%3A%22file_size%22%2C%22order%22%3A%22DESC%22%7D"
            );
        });

        it("encodes empty state", () => {
            // Arrange
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [],
            };

            // Act
            const result = SearchParams.encode(components);

            // Assert
            expect(result).to.be.equal("");
        });

        it("encodes source URIs when 'string' type is provided", () => {
            // Arrange
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [
                    {
                        name: "Fake Collection",
                        uri: "fake-uri.test",
                    },
                ],
            };

            // Act
            const result = SearchParams.encode(components);

            // Assert
            expect(result).to.be.equal(
                "source=%7B%22name%22%3A%22Fake+Collection%22%2C%22uri%22%3A%22fake-uri.test%22%7D"
            );
        });

        it("encodes source URI is undefined (e.g., AICS FMS)", () => {
            // Arrange
            const mockSourceWithoutUri: Source = {
                name: "datasource-without-uri",
            };
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [
                    mockSourceWithoutUri, // does not have a uri
                    mockMarkdownSource, // risks overwriting source files
                ],
            };

            // Act
            const result = SearchParams.encode(components, {}); // No urls found in markdown

            // Assert
            // Should keep both sources since the markdown didn't contain any urls
            expect(result).to.contain(mockSourceWithoutUri.name);
            expect(result).to.contain(mockMarkdownSource.uri);
        });

        it("encodes only the markdown file if all other sources are already contained in the markdown", () => {
            // Arrange
            const componentsWithAllSources: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockSourceWithUri, mockMarkdownSource],
                provenanceSource: mockProvenanceSource,
                sourceMetadata: mockColumnDescriptorSource,
            };
            // Encoding SearchParams with only the md source should be functionally equivalent
            const componentsWithoutSources: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockMarkdownSource],
            };

            // Act
            const expected = SearchParams.encode(componentsWithoutSources);
            const result = SearchParams.encode(componentsWithAllSources, {
                dataSource: mockSourceWithUri,
                provenanceSource: mockProvenanceSource,
                descriptionsSource: mockColumnDescriptorSource,
            });
            expect(result).to.equal(expected);
            expect(result).to.contain(markdownSourceUri);
            expect(result).to.not.contain(mockSourceUri);
            expect(result).to.not.contain(provenanceSourceUri);
            expect(result).to.not.contain(colDescrSourceUri);
        });

        it("encodes provenances sources that are not already contained in the markdown", () => {
            // Arrange
            const componentsWithAllSources: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockSourceWithUri, mockMarkdownSource],
                provenanceSource: mockProvenanceSource,
                sourceMetadata: mockColumnDescriptorSource,
            };
            const componentsWithProvSource: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockMarkdownSource],
                provenanceSource: mockProvenanceSource,
            };

            // Act
            const expected = SearchParams.encode(componentsWithProvSource);
            // The provenance url is not in the markdown map
            const result = SearchParams.encode(componentsWithAllSources, {
                dataSource: mockSourceWithUri,
                descriptionsSource: mockColumnDescriptorSource,
            });
            expect(result).to.equal(expected);
            expect(result).to.not.contain(mockSourceUri);
            expect(result).to.not.contain(colDescrSourceUri);
            expect(result).to.contain(provenanceSourceUri);
            expect(result).to.contain(markdownSourceUri);
        });

        it("encodes column descriptor sources that are not already contained in the markdown", () => {
            // Arrange
            const componentsWithAllSources: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockSourceWithUri, mockMarkdownSource],
                provenanceSource: mockProvenanceSource,
                sourceMetadata: mockColumnDescriptorSource,
            };
            const componentsWithColDescrSource: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockMarkdownSource],
                sourceMetadata: mockColumnDescriptorSource,
            };

            // Act
            const expected = SearchParams.encode(componentsWithColDescrSource);
            // The column descriptor url is not in the markdown map
            const result = SearchParams.encode(componentsWithAllSources, {
                dataSource: mockSourceWithUri,
                provenanceSource: mockProvenanceSource,
            });
            expect(result).to.equal(expected);
            expect(result).to.not.contain(mockSourceUri);
            expect(result).to.not.contain(provenanceSourceUri);
            expect(result).to.contain(colDescrSourceUri);
            expect(result).to.contain(markdownSourceUri);
        });

        it("overrides the markdown if the manually-provided uris don't match", () => {
            // Arrange
            const componentsWithAllSources: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockSourceWithUri, mockMarkdownSource],
                provenanceSource: mockProvenanceSource,
                sourceMetadata: mockColumnDescriptorSource,
            };

            const componentsWithProvidedMetadataSource: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [mockMarkdownSource],
                sourceMetadata: mockColumnDescriptorSource,
            };

            // Act
            const expected = SearchParams.encode(componentsWithProvidedMetadataSource);
            // The manually provided column description url does not match what was in the markdown
            const result = SearchParams.encode(componentsWithAllSources, {
                dataSource: mockSourceWithUri,
                provenanceSource: mockProvenanceSource,
                descriptionsSource: { name: "A different source", uri: "non-matching-uri" },
            });
            expect(result).to.equal(expected);
            expect(result).to.not.contain("non-matching-uri");
            expect(result).to.contain(colDescrSourceUri);
        });

        it("round-trips a directory-style source URL", () => {
            // Arrange
            const source: Source = {
                name: "table",
                uri: "s3://some-bucket/data/table",
            };
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                sources: [source],
            };

            // Act
            const result = SearchParams.decode(SearchParams.encode(components));

            // Assert
            expect(result.sources).to.deep.equal([source]);
        });

        // sanity/regression check
        it("generates a shorter string when using column prefixes", () => {
            // Arrange
            const columns = [
                { name: "Cell Line", width: 100 },
                { name: "Cas9", width: 150 },
                { name: "Donor Plasmid", width: 200 },
                { name: "Gene", width: 250 },
                { name: "Well.Dose.Unit", width: 150 },
                { name: "Well.Dose.Concentration", width: 300 },
            ];
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns,
            };
            const columnPrefixes = ColumnCoder.buildPrefixesFromFullPaths(
                columns.map((col) => col.name.split("."))
            );

            // Act
            const resultFull = SearchParams.encode(components, undefined);
            const resultShortened = SearchParams.encode(components, undefined, columnPrefixes);

            // Assert
            expect(resultFull.length).to.be.greaterThan(resultShortened.length);
        });
    });

    describe("getResourceNameFromSourceUrl", () => {
        it("returns the last path segment", () => {
            expect(getResourceNameFromSourceUrl("https://example.com/a/b.parquet")).to.equal(
                "b.parquet"
            );
        });

        it("ignores a query string", () => {
            expect(
                getResourceNameFromSourceUrl("https://example.com/a/b.json?versionId=7")
            ).to.equal("b.json");
        });

        it("ignores trailing slashes", () => {
            expect(getResourceNameFromSourceUrl("s3://some-bucket/data/table/")).to.equal("table");
        });
    });

    describe("getNameFromSourceUrl", () => {
        it("names a source after the last segment of its URL", () => {
            expect(getNameFromSourceUrl("https://example.com/a/b.parquet")).to.contain("b.parquet");
        });

        it("adds a suffix so two sources sharing a filename do not collide", () => {
            const name = getNameFromSourceUrl("https://a.example.com/proj1/manifest.csv");
            expect(name).to.contain("manifest.csv");
            expect(name).to.not.equal("manifest.csv");
        });

        it("names a directory URL after its last segment, ignoring trailing slashes", () => {
            expect(getNameFromSourceUrl("s3://some-bucket/data/table/")).to.contain("table");
        });
    });

    describe("decode", () => {
        it("decodes simple URL", () => {
            // Arrange
            const params = new URLSearchParams();
            const testUrl = "http://localhost:3000/myfile.csv";
            params.append("url", testUrl);

            // Act
            const result = SearchParams.decode(params.toString());

            // Assert
            expect(result).to.deep.equal({
                ...EMPTY_QUERY_COMPONENTS,
                sources: [
                    {
                        // This grabs a date and isn't particularly important so just stub it out
                        name: result.sources[0].name,
                        uri: testUrl,
                    },
                ],
            });
        });

        it("decodes encoded URL", () => {
            // Arrange
            const expectedAnnotationNames = ["Plate Barcode", "Donor Plasmid", "Balls?"];
            const expectedFilters = [
                { name: "Cas9", value: "spCas9" },
                { name: "Donor Plasmid", value: "ACTB-mEGFP" },
            ];
            const expectedFuzzyFilters = [
                { annotationName: AnnotationName.FILE_NAME },
                { annotationName: AnnotationName.FILE_PATH },
            ];
            const expectedIncludeFilters = [{ annotationName: "Gene" }];
            const expectedExcludeFilters = [{ annotationName: "Cell Line" }];
            const expectedOpenFolders = [
                ["3500000654"],
                ["3500000654", "ACTB-mEGFP"],
                ["3500000654", "ACTB-mEGFP", false],
                ["3500000654", "ACTB-mEGFP", true],
            ];
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: expectedAnnotationNames,
                filters: [
                    ...expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                    ...expectedFuzzyFilters.map(
                        (fuzzyFilter) => new FuzzyFilter(fuzzyFilter.annotationName)
                    ),
                    ...expectedExcludeFilters.map(
                        (excludeFilter) => new NoValueFilter(excludeFilter.annotationName)
                    ),
                    ...expectedIncludeFilters.map(
                        (includeFilter) => new AnyValueFilter(includeFilter.annotationName)
                    ),
                ],
                hasUserSelectedColumns: false,
                openFolders: expectedOpenFolders.map((folder) => new FileFolder(folder)),
                showNoValueGroups: false,
                sortColumn: new FileSort(AnnotationName.UPLOADED, SortOrder.DESC),
                sourceMetadata: undefined,
                provenanceSource: undefined,
                provOriginId: undefined,
                sources: [mockSource],
            };
            const encodedUrl = SearchParams.encode(components);
            const encodedUrlWithWhitespace = " " + encodedUrl + " ";

            // Act
            const result = SearchParams.decode(encodedUrlWithWhitespace);

            // Assert
            expect(result).to.deep.equal(components);
        });

        it("decodes to empty app state", () => {
            // Arrange
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hasUserSelectedColumns: false,
                hierarchy: [],
                filters: [],
                openFolders: [],
                showNoValueGroups: false,
                sortColumn: undefined,
                sourceMetadata: undefined,
                provenanceSource: undefined,
                provOriginId: undefined,
                sources: [],
            };
            const encodedUrl = SearchParams.encode(components);

            // Act
            const result = SearchParams.decode(encodedUrl);

            // Assert
            expect(result).to.deep.equal(components);
        });

        it("round-trips every column when the columns are the user's selection", () => {
            // Arrange
            const columns = [
                { name: "Cell Line", width: 100 },
                { name: "Cas9", width: 150 },
                { name: "Donor Plasmid", width: 200 },
                { name: "Gene", width: 250 },
                { name: "Plate Barcode", width: 300 },
                { name: "Balls?", width: 350 },
                { name: "Lifting?", width: 400 },
            ];
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns,
                hasUserSelectedColumns: true,
            };

            // Act
            const result = SearchParams.decode(SearchParams.encode(components));

            // Assert
            expect(result.hasUserSelectedColumns).to.be.true;
            expect(result.columns).to.deep.equal(columns);
        });

        it("round-trips every column when shortening with column prefixes", () => {
            // Arrange
            const columns = [
                { name: "Cell Line", width: 100 },
                { name: "Cas9", width: 150 },
                { name: "Donor Plasmid", width: 200 },
                { name: "Gene", width: 250 },
                { name: "Plate Barcode", width: 300 },
            ];
            const columnPrefixes = ColumnCoder.buildPrefixesFromFullPaths(
                columns.map((col) => [col.name])
            );
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns,
                hasUserSelectedColumns: true,
            };
            const prefixResolver = ColumnCoder.createPrefixResolver(
                columns.map((col) => [col.name])
            );

            // Act
            const result = SearchParams.decode(
                SearchParams.encode(components, undefined, columnPrefixes),
                prefixResolver
            );

            // Assert
            expect(result.hasUserSelectedColumns).to.be.true;
            expect(result.columns).to.deep.equal(columns);
        });

        it("round-trips every nested column when shortening with column prefixes", () => {
            // Arrange
            const wellUnitPath = ["Well", "Dose", "Unit"];
            const wellConcentrationPath = ["Well", "Dose", "Concentration"];
            const wellDescriptionPath = ["Well", "Description", "Concentration"];
            const solutionPath = ["Solution", "Concentration"];
            const solutionIndexPath = ["Solution index"]; // consistency check: non-nested path
            const columnPaths = [
                wellUnitPath,
                wellConcentrationPath,
                wellDescriptionPath,
                solutionPath,
                solutionIndexPath,
            ];

            const columns: Column[] = columnPaths.map((path) => {
                return {
                    name: path.join("."),
                    width: DEFAULT_COLUMN_WIDTH,
                };
            });
            const columnPrefixes = ColumnCoder.buildPrefixesFromFullPaths(columnPaths);
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns,
                hasUserSelectedColumns: true,
            };
            const prefixResolver = ColumnCoder.createPrefixResolver(columnPaths);

            // Act
            const result = SearchParams.decode(
                SearchParams.encode(components, undefined, columnPrefixes),
                prefixResolver
            );

            // Assert
            expect(result.hasUserSelectedColumns).to.be.true;
            expect(result.columns).to.deep.equal(columns);
        });

        // Regression test; the resolver sometimes needs to be used OUTSIDE of SearchParams.decode
        // if annotations haven't been loaded/parsed yet at decode time (e.g., in receiveAnnotationsLogic),
        // so returns prefixes instead of full names by default
        it("returns shortened column prefixes when no prefix resolver is provided", () => {
            // Arrange
            const columnPaths = [
                ["Cell Line"],
                ["Cas9"],
                ["Gene"],
                ["Well", "Dose", "Unit"],
                ["Well", "Description"],
            ];
            const columns = columnPaths.map((path) => {
                return {
                    name: path.join("."),
                    width: DEFAULT_COLUMN_WIDTH,
                };
            });
            const columnPrefixes = ColumnCoder.buildPrefixesFromFullPaths(columnPaths);
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns,
                hasUserSelectedColumns: true,
            };

            // Act
            const result = SearchParams.decode(
                SearchParams.encode(components, undefined, columnPrefixes)
            );

            // Assert
            expect(result.hasUserSelectedColumns).to.be.true;
            expect(result.columns?.length).to.equal(columns.length);
            columnPrefixes.forEach((prefix) => {
                expect(result.columns?.some((column) => column.name === prefix)).to.be.true;
            });
        });

        it("decodes a legacy (non-prefix-shortened) URL even when a prefix resolver is passed in", () => {
            // Arrange
            const columnPaths = [
                ["Cell Line"],
                ["Cas9"],
                ["Gene"],
                ["Well", "Dose", "Unit"],
                ["Well", "Description"],
            ];
            const columns = columnPaths.map((path) => {
                return {
                    name: path.join("."),
                    width: DEFAULT_COLUMN_WIDTH,
                };
            });
            const expectedAnnotationNames = ["Plate Barcode", "Donor Plasmid"];
            const expectedFilters = [
                { name: "Cas9", value: "spCas9" },
                { name: "Donor Plasmid", value: "ACTB-mEGFP" },
            ];
            const expectedOpenFolders = [["3500000654"], ["3500000654", "ACTB-mEGFP"]];
            const components: SearchParamsComponents = {
                columns,
                fileView: FileView.LIST,
                hasUserSelectedColumns: true,
                hierarchy: expectedAnnotationNames,
                filters: [...expectedFilters.map(({ name, value }) => new FileFilter(name, value))],
                openFolders: expectedOpenFolders.map((folder) => new FileFolder(folder)),
                showNoValueGroups: false,
                sortColumn: new FileSort(AnnotationName.UPLOADED, SortOrder.DESC),
                sourceMetadata: undefined,
                provenanceSource: undefined,
                provOriginId: undefined,
                sources: [mockSource],
            };
            // Not providing a prefix map, so should use full names
            const encodedWithoutPrefixes = SearchParams.encode(components);

            const prefixResolver = ColumnCoder.createPrefixResolver(columnPaths);
            // Shouldn't actually need to use the resolver even though it's passed in
            const result = SearchParams.decode(encodedWithoutPrefixes, prefixResolver);

            // Assert
            expect(result).to.deep.equal(components);
            // equivalent check as the deep equal, but just to be rigorous/explicit
            expect(
                columns.forEach((fullName) => result.columns?.some((column) => column === fullName))
            );
        });

        it("keeps the original column plus newer matches when annotations were added after encoding", () => {
            // Arrange
            const originalColumnPaths = [["Cell Line"], ["Channel"], ["Gene"]];
            const originalColumns = originalColumnPaths.map((path) => {
                return {
                    name: path.join("."),
                    width: DEFAULT_COLUMN_WIDTH,
                };
            });
            const newColumnPaths = [...originalColumnPaths, ["Channel color"]];

            // encode against ["Channel"] -> prefix "ch~";
            const columnPrefixes = ColumnCoder.buildPrefixesFromFullPaths(originalColumnPaths);
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns: originalColumns,
                hasUserSelectedColumns: true,
            };

            // decode against [["Channel"], ["ChannelColor"]] -> "ch~" is now ambiguous
            const prefixResolver = ColumnCoder.createPrefixResolver(newColumnPaths);

            // Act
            const result = SearchParams.decode(
                SearchParams.encode(components, undefined, columnPrefixes),
                prefixResolver
            );

            // Assert
            // There should now be more columns than we originally encoded
            expect(result.columns?.length).to.be.greaterThan(originalColumns.length);
            // original column still present
            expect(result.columns).to.deep.include({
                name: "Channel",
                width: DEFAULT_COLUMN_WIDTH,
            });
            // new matching column also present
            expect(result.columns).to.deep.include({
                name: "Channel color",
                width: DEFAULT_COLUMN_WIDTH,
            });
        });

        it("Truncates columns when displaying every available annotation", () => {
            // Arrange
            const columns = [
                { name: "Cell Line", width: 100 },
                { name: "Cas9", width: 150 },
                { name: "Donor Plasmid", width: 200 },
                { name: "Gene", width: 250 },
                { name: "Plate Barcode", width: 300 },
                { name: "Balls?", width: 350 },
                { name: "Lifting?", width: 400 },
            ];
            const components: SearchParamsComponents = {
                ...EMPTY_QUERY_COMPONENTS,
                columns,
            };

            // Act
            const result = SearchParams.decode(SearchParams.encode(components));

            // Assert
            expect(result.hasUserSelectedColumns).to.be.false;
            expect(result.columns).to.deep.equal(columns.slice(0, 6));
        });

        it("Removes folders that are too deep for hierachy", () => {
            // Arrange
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.SMALL_THUMBNAIL,
                hierarchy: ["Cell Line"],
                filters: [],
                openFolders: [new FileFolder(["AICS-0"]), new FileFolder(["AICS-0", false])],
                sources: [],
            };
            const encodedUrl = SearchParams.encode(components);

            // Act / Assert
            const { openFolders } = SearchParams.decode(encodedUrl);
            expect(openFolders).to.deep.equal([new FileFolder(["AICS-0"])]);
        });

        it("Throws error when sort order is not DESC or ASC", () => {
            // Arrange
            const expectedAnnotationNames = ["Plate Barcode", "Donor Plasmid", "Balls?"];
            const expectedFilters = [
                { name: "Cas9", value: "spCas9" },
                { name: "Donor Plasmid", value: "ACTB-mEGFP" },
            ];
            const expectedOpenFolders = [
                ["3500000654"],
                ["3500000654", "ACTB-mEGFP"],
                ["3500000654", "ACTB-mEGFP", false],
                ["3500000654", "ACTB-mEGFP", true],
            ];
            const components: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LARGE_THUMBNAIL,
                hierarchy: expectedAnnotationNames,
                filters: expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                openFolders: expectedOpenFolders.map((folder) => new FileFolder(folder)),
                sortColumn: new FileSort(AnnotationName.FILE_PATH, "Garbage" as any),
                sources: [],
            };
            const encodedUrl = SearchParams.encode(components);

            // Act / Assert
            expect(() => SearchParams.decode(encodedUrl)).to.throw();
        });

        it("encodes the provenance ID if there is a provenance source", () => {
            // Arrange
            const componentsWithProvID: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                showNoValueGroups: false,
                sortColumn: undefined,
                sourceMetadata: undefined,
                provenanceSource: mockProvenanceSource,
                provOriginId: "test-id",
                sources: [],
            };
            const encodedUrl = SearchParams.encode(componentsWithProvID);

            // Act
            const result = SearchParams.decode(encodedUrl);

            // Assert
            expect(result.provOriginId).to.equal(componentsWithProvID.provOriginId);
        });

        // The markdown may or may not include a provenance url, but we keep the ID just in case
        it("encodes the provenance ID if there is a markdown source", () => {
            // Arrange
            const componentsWithProvID: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                showNoValueGroups: false,
                sortColumn: undefined,
                sourceMetadata: undefined,
                provenanceSource: undefined,
                provOriginId: "test",
                sources: [mockMarkdownSource],
            };
            const encodedUrl = SearchParams.encode(componentsWithProvID, {
                provenanceSource: { name: "Prov source", uri: "test.csv" },
            });

            // Act
            const result = SearchParams.decode(encodedUrl);

            // Assert
            expect(result.provOriginId).to.equal(componentsWithProvID.provOriginId);
        });

        it("drops the provenance ID if there is no possibility of a provenance source", () => {
            // Arrange
            const componentsWithProvID: SearchParamsComponents = {
                columns: [],
                fileView: FileView.LIST,
                hierarchy: [],
                filters: [],
                openFolders: [],
                showNoValueGroups: false,
                sortColumn: undefined,
                sourceMetadata: undefined,
                provenanceSource: undefined,
                provOriginId: "test",
                sources: [mockSourceWithUri],
            };
            const encodedUrl = SearchParams.encode(componentsWithProvID);

            // Act
            const result = SearchParams.decode(encodedUrl);

            // Assert
            expect(result.provOriginId).to.be.undefined;
        });
    });

    describe("convert to python pandas string", () => {
        it("converts groupings", () => {
            // Arrange
            const expectedAnnotationNames = ["Cell Line", "Donor Plasmid", "Lifting?"];
            const components: Partial<SearchParamsComponents> = {
                hierarchy: expectedAnnotationNames,
                sources: [mockSourceWithUri],
            };
            const expectedPandasGroups = expectedAnnotationNames.map(
                (annotation) => `.groupby('${annotation}', group_keys=True).apply(lambda x: x)`
            );
            const expectedResult = `df${expectedPandasGroups.join("")}`;

            // Act
            const result = SearchParams.convertToPython(components, mockOS);

            // Assert
            expect(result).to.contain(expectedResult);
        });

        describe("'all values' filters", () => {
            const toPython = (type: FilterType, values = ["small", "low"], name = "Phenotype") =>
                SearchParams.convertToPython(
                    {
                        filters: values.map((value) => new FileFilter(name, value, type)),
                        sources: [mockSourceWithUri],
                    },
                    mockOS
                );
            const countOf = (text: string, part: string) => text.split(part).length - 1;

            it("ANDs one whole-entry match per value for ALL filters", () => {
                const result = toPython(FilterType.ALL);
                expect(countOf(result, '.str.contains(r"')).to.equal(2);
                expect(countOf(result, " & ")).to.equal(1);
                expect(result).to.contain(".query('`Phenotype`.str.contains(r\"(?:,");
                expect(result).to.contain(", engine='python')");
                expect(result).to.not.contain("Not exported");
            });

            it("leaves out values with quotes and says so", () => {
                const result = toPython(FilterType.ALL, ["it's"]);
                expect(result).to.not.contain(".query(");
                expect(result).to.contain("Not exported");
                expect(result).to.contain("Phenotype");
            });

            it("still ORs default values without the python engine", () => {
                const result = toPython(FilterType.DEFAULT);
                expect(result).to.contain(
                    `.query('\`Phenotype\`=="small" | \`Phenotype\`=="low"')`
                );
                expect(result).to.not.contain("engine=");
            });
        });

        it("converts filters", () => {
            // Arrange
            const expectedFilters = [
                { name: "Cas9", value: "spCas9" },
                { name: "Donor Plasmid", value: "ACTB-mEGFP" },
            ];
            const components: Partial<SearchParamsComponents> = {
                filters: expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                sources: [mockSourceWithUri],
            };
            const expectedPandasQueries = expectedFilters.map(
                (filter) => `\`${filter.name}\`=="${filter.value}"`
            );
            const expectedResult = `df.query('${expectedPandasQueries[0]}').query('${expectedPandasQueries[1]}')`;

            // Act
            const result = SearchParams.convertToPython(components, mockOS);

            // Assert
            expect(result).to.contain(expectedResult);
        });

        it("converts same filter with multiple values", () => {
            // Arrange
            const expectedFilters = [
                { name: "Gene", value: "AAVS1" },
                { name: "Gene", value: "ACTB" },
            ];
            const components: Partial<SearchParamsComponents> = {
                filters: expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                sources: [mockSourceWithUri],
            };
            const expectedPandasQueries = expectedFilters.map(
                (filter) => `\`${filter.name}\`=="${filter.value}"`
            );
            const expectedResult = `df.query('${expectedPandasQueries[0]} | ${expectedPandasQueries[1]}')`;

            // Act
            const result = SearchParams.convertToPython(components, mockOS);

            // Assert
            expect(result).to.contain(expectedResult);
        });

        it("converts sorts", () => {
            // Arrange
            const components: Partial<SearchParamsComponents> = {
                sortColumn: new FileSort(AnnotationName.UPLOADED, SortOrder.DESC),
                sources: [mockSourceWithUri],
            };
            const expectedPandasSort = `.sort_values(by='${AnnotationName.UPLOADED}', ascending=False`;
            const expectedResult = `df${expectedPandasSort}`;

            // Act
            const result = SearchParams.convertToPython(components, mockOS);

            // Assert
            expect(result).to.contain(expectedResult);
        });

        it("provides info on converting external data source to pandas dataframe", () => {
            // Arrange
            const components: Partial<SearchParamsComponents> = {
                sources: [mockSourceWithUri],
            };
            const expectedResult = `df = pd.read_csv('${mockSourceWithUri.uri}').astype('str')`;

            // Act
            const result = SearchParams.convertToPython(components, mockOS);

            // Assert
            expect(result).to.contain(expectedResult);
        });

        it("adds raw flag in pandas conversion code for Windows OS", () => {
            // Arrange
            const components: Partial<SearchParamsComponents> = {
                sources: [mockSourceWithUri],
            };
            const expectedResult = `df = pd.read_csv(r'${mockSourceWithUri.uri}').astype('str')`;

            // Act
            const result = SearchParams.convertToPython(components, "Windows_NT");

            // Assert
            expect(result).to.contain(expectedResult);
        });

        it("arranges query elements in correct order", () => {
            // Arrange
            const expectedAnnotationNames = ["Plate Barcode"];
            const expectedFilters = [
                { name: "Cas9", value: "spCas9" },
                { name: "Donor Plasmid", value: "ACTB-mEGFP" },
            ];
            const components: Partial<SearchParamsComponents> = {
                hierarchy: expectedAnnotationNames,
                filters: expectedFilters.map(({ name, value }) => new FileFilter(name, value)),
                sortColumn: new FileSort(AnnotationName.UPLOADED, SortOrder.DESC),
                sources: [mockSourceWithUri],
            };
            const expectedResult =
                /df\.groupby\(.*\)\.query\(.*\)\.query\(.*\)\.sort_values\(.*\)/i;

            // Act
            const result = SearchParams.convertToPython(components, mockOS);

            // Assert
            expect(result).to.match(expectedResult);
        });
    });
});
