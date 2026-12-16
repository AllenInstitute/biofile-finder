import { Icon } from "@fluentui/react";
import * as React from "react";
import { Link } from "react-router-dom";

import { GroupSlug, Page, PageSlug, SectionHeading, userGuidePath } from "./types";

export const OTHER_RESOURCES_CONTENT: Page[] = [
    {
        slug: PageSlug.StorageOptions,
        title: "Storage options",
        intro: "Whether cloud, local, or network storage, BioFile Finder (BFF) is agnostic of where your files live. The only requirement is that the metadata file is accessible to the browser running BFF.",
        sections: [
            {
                heading: SectionHeading.CloudStorage,
                body: (
                    <>
                        <h3>Public vs private</h3>
                        <p>
                            BFF works with both public and private data by using the access that
                            already exists. BFF loads files with ordinary browser requests, so it
                            can read anything your browser can already reach. It does not accept
                            storage credentials (such as an S3 access key and secret key) or sign
                            requests, and it does not introduce a separate authentication or
                            authorization layer. BFF does require that{" "}
                            <Link
                                to={userGuidePath(
                                    GroupSlug.OtherResources,
                                    PageSlug.AvoidingCORSErrors
                                )}
                            >
                                CORS permissions
                            </Link>{" "}
                            are configured on the bucket so the browser can access the files.
                        </p>
                        <h4>Private buckets</h4>
                        <ul>
                            <li>
                                <strong>Presigned URL</strong> — Generate a time-limited URL that
                                carries the access itself and open that in BFF. Your keys are never
                                entered into BFF. For example, with the AWS CLI:{" "}
                                <code>
                                    aws s3 presign s3://my-bucket/metadata.csv --expires-in 3600
                                </code>
                            </li>
                            <li>
                                <strong>Private network or VPN</strong> — If the bucket is only
                                reachable from a private network, BFF works as long as your browser
                                is on that network.
                            </li>
                        </ul>
                        <p>
                            A presigned URL only grants access to that one file. Files referenced
                            inside your metadata (for example images) need their own access, and any
                            tool you open them with must handle its own authentication.
                        </p>
                    </>
                ),
            },
            {
                heading: SectionHeading.CloudStorageExamples,
                body: (
                    <>
                        <h3>Open source image archives (IDR, BIA, SSBD)</h3>
                        <p>
                            A useful way to think about integrating the Image Data Resource (IDR),
                            BioImage Archive (BIA), and SSBD with BFF is that they occupy different
                            layers of the bioimaging data stack, and BFF can act as a unified
                            discovery and navigation layer on top of them.
                        </p>
                        <h4>How each resource differs</h4>
                        <ul>
                            <li>
                                <strong>IDR (Image Data Resource)</strong> — Acts as a curated,
                                analysis-rich repository. Contains re-annotated datasets with strong
                                experimental structure (plates, wells, phenotypes, publications).
                                Best suited for exploration of complete biological studies.
                            </li>
                            <li>
                                <strong>BioImage Archive (BIA)</strong> — Acts as a raw data
                                deposition archive. Stores original imaging data from experiments,
                                often before heavy curation. Best suited for long-term storage and
                                reproducibility of raw microscopy data.
                            </li>
                            <li>
                                <strong>SSBD (Systems Science of Biological Dynamics)</strong> —
                                Acts as a modeling and dynamics-oriented repository. Focuses on
                                time-series, quantitative measurements, and computational models.
                                Best suited for quantitative and dynamic systems biology data rather
                                than raw image browsing.
                            </li>
                        </ul>
                        <h4>How BFF can use them together</h4>
                        <p>
                            BFF can act as a unified metadata and exploration layer across all
                            three:
                        </p>
                        <ul>
                            <li>
                                From <strong>IDR</strong>, BFF can link directly to structured
                                experimental datasets with rich biological context (e.g., plate →
                                well → image relationships are already well-defined).
                            </li>
                            <li>
                                From <strong>BioImage Archive</strong>, BFF can expose raw datasets
                                by indexing the deposited image files and attaching whatever
                                metadata the dataset provides.
                            </li>
                            <li>
                                From <strong>SSBD</strong>, where quantitative measurements and
                                computational models are organized per dataset rather than per
                                image, BFF can surface the individual images as rows — making them
                                browsable alongside that dataset-level data.
                            </li>
                        </ul>
                        <p>
                            By sitting on top of these resources, BFF provides a single search and
                            discovery interface across raw (BIA), curated (IDR), and
                            quantitative/model-based (SSBD) datasets — allowing cross-repository
                            linking and normalized navigation from raw images through to derived
                            analysis.
                        </p>
                        <h3>Google Sheets</h3>
                        <p>You can use Google Sheets to publish your dataset publicly as a CSV:</p>
                        <ol>
                            <li>
                                Click <strong>File</strong> in the toolbar
                            </li>
                            <li>
                                Choose <strong>Share</strong>, then <strong>Publish to web</strong>
                            </li>
                            <li>
                                Select the sheet you want to publish and select{" "}
                                <strong>Comma-separated values</strong>
                            </li>
                            <li>
                                Click <strong>Publish</strong> and copy/paste the link into BFF
                            </li>
                        </ol>
                        <h3>GitHub</h3>
                        <p>
                            In GitHub you can link to the <strong>Raw</strong> version of a file in
                            a repository to share the dataset with anyone that has access to that
                            repository. This also provides implicit dataset versioning, which can be
                            very useful for collaboration.
                        </p>
                        <ol>
                            <li>
                                In GitHub, navigate to the file in the repository you want to
                                publish
                            </li>
                            <li>
                                Click the <strong>Raw</strong> button
                            </li>
                            <li>Copy and paste the URL from the browser into BFF</li>
                        </ol>
                        <p>
                            New to GitHub?{" "}
                            <a
                                href="https://docs.github.com/en/get-started/start-your-journey"
                                target="_blank"
                                rel="noreferrer"
                            >
                                See GitHub documentation{" "}
                                <Icon iconName="OpenInNewWindow" className="ug-icon-sm" />
                            </a>
                        </p>
                        <h3>AWS S3</h3>
                        <p>
                            Your organization may provide support for choosing the best option, but
                            AWS S3 is a commonly used cloud storage service compatible with BFF that
                            you may consider.{" "}
                            <a href="https://aws.amazon.com/s3/" target="_blank" rel="noreferrer">
                                See AWS S3 documentation{" "}
                                <Icon iconName="OpenInNewWindow" className="ug-icon-sm" />
                            </a>
                            .
                        </p>
                    </>
                ),
            },
            {
                heading: "Local and network storage",
                body: (
                    <>
                        <p>
                            BFF can load a metadata file from a local hard drive or network-attached
                            storage. However, because BFF runs in the browser, local paths are not
                            persisted — if you refresh the page or share the link, you will be
                            prompted to reload the metadata file.
                        </p>
                        <p>
                            Files referenced in the dataset can also live locally or on a network
                            drive, but they can only be opened in desktop applications (e.g. FIJI).
                            Web-based viewers do not have access to the local file system. If the
                            drive is disconnected, BFF will still display the metadata but the
                            viewers will be unable to open the files.
                        </p>
                    </>
                ),
            },
        ],
    },

    {
        slug: PageSlug.AvoidingCORSErrors,
        title: "Avoiding CORS errors",
        intro: "You may need to set up CORS permissions on your cloud bucket to enable bff.allencell.org to access your files. The same will be true for any web-based image viewers — for example vole.allencell.org — that you want to use to view your data.",
        sections: [
            {
                heading: "Setting up CORS permissions",
                body: (
                    <>
                        <p>
                            CORS (Cross-Origin Resource Sharing) permissions tell your cloud storage
                            bucket which web origins are allowed to read its files. Without this,
                            browsers block BFF and web-based viewers from accessing your data.
                        </p>
                        <p>
                            Example for AWS S3:{" "}
                            <a
                                href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/ManageCorsUsing.html"
                                target="_blank"
                                rel="noreferrer"
                            >
                                AWS CORS documentation{" "}
                                <Icon iconName="OpenInNewWindow" className="ug-icon-sm" />
                            </a>
                            .
                        </p>
                        <h3>Recommended configuration</h3>
                        <p>
                            BFF needs both <code>GET</code> and <code>HEAD</code> listed as allowed
                            methods, and <code>AllowedHeaders</code> must be set. Omitting any of
                            these can cause CORS errors. Example (XML format) for AWS S3:
                        </p>
                        <pre>
                            <code>{`<CORSConfiguration>
  <CORSRule>
    <AllowedOrigin>https://bff.allencell.org</AllowedOrigin>
    <AllowedMethod>GET</AllowedMethod>
    <AllowedMethod>HEAD</AllowedMethod>
    <AllowedHeaders>*</AllowedHeaders>
  </CORSRule>
</CORSConfiguration>`}</code>
                        </pre>
                        <p>
                            To also allow web-based viewers such as vole.allencell.org, add an{" "}
                            <code>AllowedOrigin</code> entry for each additional origin.
                        </p>
                    </>
                ),
            },
        ],
    },
];
