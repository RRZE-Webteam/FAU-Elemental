<?php

/**
 * Title: Mini List: File
 * Slug: fau-elemental/mini-list-file
 * Categories: fau-elemental
 * Description: A list of files with a headline and a button to view more files.
 * Block Types: core/post-content
 * Post Types: post, page
 */

$demo_url = get_theme_file_uri('assets/images/Demo-Cover.webp');
$file_details = array('filename' => 'Demo-Cover', 'filesize' => 3680, 'mime_type' => 'image/webp');
$file_labels = array(
    'cover' => __('Cover image for file', 'fau-elemental'),
    'download' => __('Download', 'fau-elemental'),
);
$download_label = $file_details['filename'] . ' ' . $file_labels['download'];
?>

<!-- wp:group {"className":"mini-list-file"} -->
<div class="wp-block-group mini-list-file">

    <!-- wp:fau-elemental/fau-meta-headline {"headline":"Dateien","id":""} -->
    <h2 class="wp-block-fau-elemental-fau-meta-headline" id="headline-">Dateien</h2>
    <!-- /wp:fau-elemental/fau-meta-headline -->

    <?php foreach (array(true, true, false) as $has_cover) :
        $file_attributes = array(
            'href' => $demo_url,
            'fileDetails' => $file_details,
            'fileLabels' => $file_labels,
        );
        if ($has_cover) {
            $file_attributes['useFileAsCover'] = true;
            $file_attributes['coverImage'] = array('url' => $demo_url, 'alt' => '');
        }
        ?>
    <!-- wp:file <?php echo serialize_block_attributes($file_attributes); ?> -->
    <div class="wp-block-file">
        <div class="wp-block-file__content-wrapper">
            <figure class="file-cover-image" aria-label="<?php echo esc_attr($file_labels['cover']); ?>">
                <?php if ($has_cover) : ?>
                    <img src="<?php echo esc_url($demo_url); ?>" alt="">
                <?php endif; ?>
            </figure>
            <section class="wp-block-file">
                <div class="file-content">
                    <div class="wp-block-file">
                        <a href="<?php echo esc_url($demo_url); ?>">File Titel</a>
                        <a href="<?php echo esc_url($demo_url); ?>" class="wp-block-file__button wp-element-button" download aria-label="<?php echo esc_attr($download_label); ?>" role="button"></a>
                    </div>
                    <div class="file-info-wrapper">
                        <dl class="file-info-list">
                            <div class="file-info-item">
                                <dt class="file-info-term">File Name</dt>
                                <dd class="file-info-definition"><?php echo esc_html($file_details['filename']); ?></dd>
                            </div>
                            <div class="file-info-item">
                                <dt class="file-info-term">File Size</dt>
                                <dd class="file-info-definition"><?php echo round($file_details['filesize'] / KB_IN_BYTES); ?> KB</dd>
                            </div>
                            <div class="file-info-item">
                                <dt class="file-info-term">File Type</dt>
                                <dd class="file-info-definition">WEBP</dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </section>
        </div>
    </div>
    <!-- /wp:file -->
    <?php endforeach; ?>

    <!-- wp:buttons {"layout":{"type":"flex","justifyContent":"right"}} -->
    <div class="wp-block-buttons">
        <!-- wp:button -->
        <div class="wp-block-button"><a class="wp-block-button__link wp-element-button">Weitere Inhalte</a></div>
        <!-- /wp:button -->
    </div>
    <!-- /wp:buttons -->

    <!-- wp:paragraph -->
    <p></p>
    <!-- /wp:paragraph -->
</div>
<!-- /wp:group -->
