import { addFilter } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';
import {
	InspectorControls,
	MediaUpload,
	MediaUploadCheck,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, Button } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { getSaveElement } from '@wordpress/blocks';
import { useEffect, cloneElement } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

// Shared utility functions
const formatFileSize = ( bytes ) => {
	if ( ! bytes ) {
		return '';
	}

	const sizes = [ 'Bytes', 'KB', 'MB', 'GB', 'TB' ];
	if ( bytes === 0 ) {
		return '0 Byte';
	}

	const i = parseInt( Math.floor( Math.log( bytes ) / Math.log( 1024 ) ) );
	return Math.round( bytes / Math.pow( 1024, i ), 2 ) + ' ' + sizes[ i ];
};

const getFileType = ( fileDetails ) => {
	if ( ! fileDetails?.mime_type ) {
		return '';
	}

	const mimeType = fileDetails.mime_type;
	const mimeParts = mimeType.split( '/' );
	if ( mimeParts.length !== 2 ) {
		return mimeType.toUpperCase();
	}

	const mimeMap = {
		'application/pdf': 'PDF',
		'image/jpeg': 'JPEG',
		'image/png': 'PNG',
		'application/msword': 'DOC',
		'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
			'DOCX',
		'application/vnd.ms-excel': 'XLS',
		'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
			'XLSX',
	};
	return mimeMap[ mimeType ] || mimeParts[ 1 ].toUpperCase();
};

// Change block behaviour
addFilter(
	'blocks.registerBlockType',
	'fau-elemental/edit-file-block-settings',
	( settings, name ) => {
		if ( name !== 'core/file' ) {
			return settings;
		}

		// Ensure this is only done once.
		if ( settings.fauModded ) {
			return settings;
		}
		settings.fauModded = true;

		// Store the original edit component
		const OriginalEdit = settings.edit;

		// Clone the settings before we modify it
		const originalSettings = { ...settings };

		// Deprecation for old Core-Markup
		const oldSaveFn = settings.save;
		const coreFileDeprecation = {
			supports: { ...settings.supports },
			attributes: { ...settings.attributes },
			save: oldSaveFn,
			migrate( attributes ) {
				return {
					...attributes,
					coverImage: null,
					fileDetails: null,
				};
			},
		};
		settings.deprecated = [
			coreFileDeprecation,
			...( settings.deprecated || [] ),
		];

		// Add custom attributes
		settings.attributes = {
			...( settings.attributes || {} ),
			coverImage: {
				type: 'object',
				default: null,
			},
			fileDetails: {
				type: 'object',
				default: null,
			},
			// Patterns can supply their translated labels with the saved markup.
			fileLabels: {
				type: 'object',
			},
		};

		// Remove PDF preview support entirely
		settings.supports = {
			...( settings.supports || {} ),
			align: false,
			displayPreview: false,
		};

		// Wrap the edit component to ensure no unwanted changes can be made
		settings.edit = ( props ) => {
			const { attributes, setAttributes } = props;

			// Remove displayPreview if it somehow gets added
			useEffect( () => {
				if ( attributes.displayPreview !== undefined ) {
					setAttributes( { displayPreview: undefined } );
				}
			}, [ attributes.displayPreview ] );

			// Enforce an empty text placeholder
			useEffect( () => {
				setAttributes( {
					downloadButtonText: ' ', // space character
					text: ' ', // space character
				} );
			}, [ attributes.downloadButtonText, attributes.text ] );

			return <OriginalEdit { ...props } />;
		};

		settings.save = ( props ) => {
			const { attributes } = props;
			const blockProps = useBlockProps.save();
			const downloadLabel =
				attributes.fileLabels?.download ||
				__( 'Download', 'fau-elemental' );

			// Get the original content with empty text
			const originalContent = getSaveElement( originalSettings, {
				...attributes,
				downloadButtonText: '',
				text: '',
			} );

			// Add file info elements for frontend display
			const fileInfoElements = attributes.fileDetails ? (
				<div className="file-info-wrapper">
					<dl className="file-info-list">
						<div className="file-info-item">
							<dt className="file-info-term">File Name</dt>
							<dd className="file-info-definition">
								{ attributes.fileDetails.filename }
							</dd>
						</div>
						<div className="file-info-item">
							<dt className="file-info-term">File Size</dt>
							<dd className="file-info-definition">
								{ formatFileSize(
									attributes.fileDetails.filesize
								) }
							</dd>
						</div>
						<div className="file-info-item">
							<dt className="file-info-term">File Type</dt>
							<dd className="file-info-definition">
								{ getFileType( attributes.fileDetails ) }
							</dd>
						</div>
					</dl>
				</div>
			) : null;

			// Add accessibility attributes to the download button and file name link
			let contentWithAccessibility = originalContent;
			if (
				originalContent &&
				originalContent.props &&
				originalContent.props.children
			) {
				const downloadButton = originalContent.props.children.find(
					( child ) =>
						child &&
						child.props &&
						child.props.className?.includes(
							'wp-block-file__button'
						)
				);
				const fileNameLink = originalContent.props.children.find(
					( child ) =>
						child &&
						child.props &&
						child.props.id?.startsWith( 'wp-block-file--media-' )
				);
				if ( downloadButton || fileNameLink ) {
					contentWithAccessibility = cloneElement( originalContent, {
						children: originalContent.props.children.map(
							( child ) => {
								if ( child && child.props ) {
									if (
										child.props.className?.includes(
											'wp-block-file__button'
										)
									) {
										return cloneElement( child, {
											'aria-label': `${
												attributes.fileDetails
													?.filename || ''
											} ${ downloadLabel }`,
											role: 'button',
											'aria-describedby':
												child.props[
													'aria-describedby'
												],
										} );
									}
									if (
										child.props.id?.startsWith(
											'wp-block-file--media-'
										)
									) {
										const fileName =
											typeof child.props.children ===
											'string'
												? child.props.children
												: attributes.fileDetails
														?.filename || '';
										return cloneElement( child, {
											'aria-label': `${ fileName } ${ downloadLabel }`,
											'aria-describedby': child.props.id,
										} );
									}
								}
								return child;
							}
						),
					} );
				}
			}

			return (
				<div { ...blockProps }>
					<div className="wp-block-file__content-wrapper">
						<figure
							className="file-cover-image"
							key="cover-image"
							aria-label={
								attributes.fileLabels?.cover ||
								__( 'Cover image for file', 'fau-elemental' )
							}
						>
							{ attributes.coverImage && (
								<img
									src={ attributes.coverImage.url }
									alt={ attributes.coverImage.alt || '' }
								/>
							) }
						</figure>
						<section className="wp-block-file">
							<div className="file-content">
								{ contentWithAccessibility }
								{ fileInfoElements }
							</div>
						</section>
					</div>
				</div>
			);
		};

		return settings;
	}
);

// Add inspector controls
const withInspectorControls = createHigherOrderComponent( ( BlockEdit ) => {
	return ( props ) => {
		const { attributes, setAttributes, name } = props;

		if ( name !== 'core/file' ) {
			return <BlockEdit { ...props } />;
		}

		// Get file details using useSelect
		const fileDetails = useSelect(
			( select ) => {
				const { getMedia } = select( 'core' );
				return attributes.id
					? getMedia( attributes.id )
					: attributes.fileDetails
					? attributes.fileDetails
					: null;
			},
			[ attributes.id ]
		);

		// Save file details to attributes when they change
		useEffect( () => {
			if ( fileDetails ) {
				const filesize =
					fileDetails.media_details?.filesize ||
					fileDetails.filesize ||
					0;

				setAttributes( {
					fileDetails: {
						filename:
							fileDetails.title?.rendered ||
							fileDetails.filename ||
							fileDetails.source_url?.split( '/' ).pop(),
						filesize,
						mime_type: fileDetails.mime_type,
					},
				} );
			}
		}, [ fileDetails ] );

		// Image handling functions
		const onSelectImage = ( media ) => {
			setAttributes( {
				coverImage: {
					id: media.id,
					url: media.url,
					alt: media.alt || '',
				},
			} );
		};

		const blockProps = useBlockProps();

		return (
			<div { ...blockProps }>
				<InspectorControls>
					<PanelBody title="Block Settings">
						<div className="editor-file-cover-image">
							<MediaUploadCheck>
								<MediaUpload
									onSelect={ onSelectImage }
									allowedTypes={ [ 'image' ] }
									value={ attributes.coverImage?.id }
									render={ ( { open } ) => (
										<div key="media-upload-container">
											{ ! attributes.coverImage && (
												<Button
													key="add-cover-button"
													onClick={ open }
													variant="secondary"
												>
													Add Cover Image
												</Button>
											) }
											{ attributes.coverImage && (
												<div key="cover-image-preview">
													<img
														key="cover-image"
														src={
															attributes
																.coverImage.url
														}
														alt={
															attributes
																.coverImage
																.alt || ''
														}
														style={ {
															maxWidth: '100%',
															marginBottom: '8px',
														} }
													/>
													<div key="cover-image-buttons">
														<Button
															key="replace-button"
															onClick={ open }
															variant="secondary"
															style={ {
																marginRight:
																	'8px',
															} }
														>
															Replace
														</Button>
														<Button
															key="remove-button"
															onClick={ () =>
																setAttributes( {
																	coverImage:
																		null,
																} )
															}
															variant="secondary"
															isDestructive
														>
															Remove
														</Button>
													</div>
												</div>
											) }
										</div>
									) }
								/>
							</MediaUploadCheck>
						</div>
					</PanelBody>
				</InspectorControls>
				<div className="wp-block-file__content-wrapper">
					<figure
						className="file-cover-image"
						key="cover-image"
						aria-label={ __(
							'Cover image for file',
							'fau-elemental'
						) }
					>
						{ attributes.coverImage && (
							<img
								src={ attributes.coverImage.url }
								alt={ attributes.coverImage.alt || '' }
							/>
						) }
					</figure>
					<section className="wp-block-file">
						<BlockEdit { ...props } />
						{ fileDetails && (
							<div className="file-info-wrapper">
								<dl className="file-info-list">
									<div className="file-info-item">
										<dt className="file-info-term">
											File Name
										</dt>
										<dd className="file-info-definition">
											{ fileDetails.title?.rendered ||
												fileDetails.filename ||
												fileDetails.source_url
													?.split( '/' )
													.pop() }
										</dd>
									</div>
									<div className="file-info-item">
										<dt className="file-info-term">
											File Size
										</dt>
										<dd className="file-info-definition">
											{ formatFileSize(
												fileDetails.media_details
													?.filesize ||
													fileDetails.filesize ||
													fileDetails.file_size ||
													fileDetails.size ||
													0
											) }
										</dd>
									</div>
									<div className="file-info-item">
										<dt className="file-info-term">
											File Type
										</dt>
										<dd className="file-info-definition">
											{ getFileType( fileDetails ) }
										</dd>
									</div>
								</dl>
							</div>
						) }
					</section>
				</div>
			</div>
		);
	};
}, 'withInspectorControls' );

addFilter(
	'editor.BlockEdit',
	'fau-elemental/with-inspector-controls',
	withInspectorControls
);
