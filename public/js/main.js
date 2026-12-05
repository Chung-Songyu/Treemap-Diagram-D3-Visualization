////// Data visualisation using D3.js library (Treemap)
let dataset;

//// Retrieve raw data for treemap
let dataRetrieveSuccess = false;
async function getData() {
    try {
        const response = await fetch('/api/data');
        dataset = await response.json();

        // Invalid endpoint/Server error
        if (!response.ok) {
            throw new Error(dataset.error);

        } else {
            console.log(dataset);

            // Data retrieved successfully
            if (typeof dataset === 'object' && Object.keys(dataset).length) {
                dataRetrieveSuccess = true;

            // Data retrieved unsuccessfully
            } else {
                throw new Error("No data retrieved");
            }
        }

    } catch (error) {
        console.log(error);
    }
}

getData().then(dataResponse => {
    // Data retrieved unsuccessfully
    if (!dataRetrieveSuccess) {
        document.getElementById("error").hidden = false;
        document.getElementById("error").innerText = "Error retrieving map data";
        return;
    }
    
    //// SVG
    // SVG configuration
    const height = 1400;
    const width = 1400;
    // https://d3js.org/d3-scale-chromatic/categorical
    const color = d3.scaleOrdinal(d3.schemeDark2);
    
    // Set SVG configuration
    const svg = d3.select("#container")
        .append("svg")
        .attr("id", "main-svg")
        .attr("height", height)
        .attr("width", width);

    // Set tooltip configuration
    const tooltip = d3.select("#container")
        .append("div")
        .attr("id", "tooltip")
        .attr("class", "hidden");
    
    //// Treemap
    const treemap = d3.treemap()
        .size([width, height])
        // Padding between leaves
        .padding(1);
    
    // Create hierarchy
    const root = d3.hierarchy(dataset, category => category.children)
        .sum(movie => movie.value);
    // Calculate leaf/rectangle placement
    treemap(root);
    
    // Structure of an element in root.leaves():
    /*{
        // From JSON
        data: {
            category: "Action"
            name: "Avatar "
            value: "760505847"
        },
        // Distance from the root (root = 0)
        depth: 2,
        // Distance to the deepest descendant
        height: 0,
        // Parent node and its properties
        parent: {...},
        // From JSON
        value: 760505847,
        // Leaf/Rectangle positioning in pixels
        x0: 2,
        x1: 184.0788370206008
        y0: 2
        y1: 250.2433989772137
    }*/
    
    //// Leaves (rectangles)
    // Set all leaves (rectangles) in treemap
    const leaf = svg.selectAll("g")
        .data(root.leaves())
        .enter()

        // Set individual leaf (rectangle) in treemap (placement of leaf's top-left corner in x- and y-dimensions)
        .append("g")
        .attr("transform", leaf => "translate(" + leaf.x0 + ", " + leaf.y0 + ")")
    
    // Set individual leaf in treemap (height and width)
    leaf.append("rect")
        .attr("height", leaf => leaf.y1 - leaf.y0)
        .attr("width", leaf => leaf.x1 - leaf.x0)

        // Set individual leaf in treemap (colour)
        .attr("fill", leaf => color(leaf.data.category))
        
        // Assign "class" attribute (value = "tile") to each individual leaf
        .attr("class", "tile")
        // Assign "data-name" attribute (value = leaf's movie name) to each individual leaf
        .attr("data-name", leaf => leaf.data.name)
        // Assign "data-category" attribute (value = leaf's movie category) to each individual leaf
        .attr("data-category", leaf => leaf.data.category)
        // Assign "data-value" attribute (value = leaf's movie sales) to each individual leaf
        .attr("data-value", leaf => leaf.data.value)
        
        // Set individual leaf's tooltip
        .on("mousemove", function (dataset, leaf) {
            // Tooltip configuration
            const tooltipOffset = {
                top: -145,
                right: -340
            };
            
            // Set position of tooltip in x- and y-dimensions
            tooltip.style("top", dataset.pageY + tooltipOffset.top + "px")
                .style("left", dataset.pageX + tooltipOffset.right + "px")
                // Tooltip content
                .html(
                    "<span style='color: " + color(leaf.data.category) + "'>Movie:</span> " + leaf.data.name +
                    "<br><span style='color: " + color(leaf.data.category) + "'>Category:</span> " + leaf.data.category +
                    "<br><span style='color: " + color(leaf.data.category) + "'>Value:</span> " + d3.format(",")(leaf.data.value)
                    )
                // Assign "data-value" attribute (value = selected leaf's movie sales) to tooltip
                .attr("data-value", leaf.data.value);

            // Show tooltip
            d3.select("#tooltip").classed("hidden", false);
            // Apply CSS settings to highlight selected leaf
            d3.select(this).classed("selected", true);
        })
        .on("mouseout", function (dataset, leaf) {
            // Hide tooltip
            d3.select("#tooltip").classed("hidden", true);
            // Remove CSS settings to de-emphasize selected leaf
            d3.select(this).classed("selected", false);
        });
    
    // Truncate word that is longer than leaf width
    function truncateWord(word, characterPerLine) {
        const finalLines = [];
        const currentLine = [];

        let letters = [...word];

        // Truncate word and add the parts to final lines
        while (letters.length > characterPerLine) {
            // Add full leaf width truncated word part to final lines
            let truncatedWord = letters.splice(0, characterPerLine - 1).join("");
            finalLines.push(truncatedWord);
        }

        // Add remaining truncated word part to current line
        currentLine.push(letters.join(""));

        return [finalLines, currentLine];
    }
    
    // Ensure leaf text wraps properly
    function wrapText(text, characterPerLine) {
        const words = text.trim().split(/\s+/);
        let finalLines = [];
        let currentLine = [];

        words.forEach(word => {
            // Add next word to current line
            const tempCurrentLine = [...currentLine, word].join(' ');

            // Next word causes current line to exceed leaf width
            if (tempCurrentLine.length > characterPerLine) {
                if (currentLine.length) {
                    // Add current line to final lines
                    finalLines.push(currentLine.join(' '));
                }

                // Next word is longer than leaf width
                if (word.length > characterPerLine) {
                    const truncatedWordParts = truncateWord(word, characterPerLine);
                    finalLines = [...finalLines, ...truncatedWordParts[0]];
                    currentLine = truncatedWordParts[1];

                } else {
                    // Create new line
                    currentLine = [word];
                }
            
            // Current line still within leaf width
            } else {
                // Confirm add next word to current line
                currentLine.push(word);
            }
        })
        
        // Add last line to final lines
        if (currentLine.length) {
            finalLines.push(currentLine.join(' '))
        }

        return finalLines;
    }
    
    // Leaf text configuration
    const tspanPadding = {
        top: 18,
        left: 5,
        subsequent: {
            top: 16
        }
    }
    
    // Set all leaf text
    // One tspan = one line of text
    leaf.append("text")
        .each(function (leaf) {
            const leafWidth = leaf.x1 - leaf.x0;
            const charPixelWidth = 11;
            const lines = wrapText(leaf.data.name, Math.floor(leafWidth / charPixelWidth));

            // Set individual leaf text lines
            d3.select(this)
                .selectAll('tspan')
                .data(lines)

                // Set individual leaf text line
                .join('tspan')

                // Padding for first line in leaf
                .attr("x", tspanPadding.left)
                .attr("y", tspanPadding.top)

                // Additional padding for subsequent lines in leaf
                .attr("dy", (leaf, index) => index * tspanPadding.subsequent.top)

                // Set individual leaf text line (content)
                .text(line => line)
                
                // Assign "class" attribute (value = "tile-text") to each individual leaf text line
                .attr("class", "tile-text")
        })
    
    //// Legend
    // Legend configuration
    const categories = [...new Set(root.leaves().map((leaf) => leaf.data.category))];
    const legendCellHeight = 25;
    const legendCellWidth = 25;
    // Pixel width for display of category name
    const legendCellGap = 140;
    const legendSvgWidth = (legendCellWidth + legendCellGap) * categories.length;
    
    // Set legend configuration
    const legend = d3.select("#container")
        .append("svg")
        .attr("id", "legend-svg")
        .attr("height", legendCellHeight)
        .attr("width", legendSvgWidth);
    
    // Set all cells in legend
    legend.append("g")
        .attr("id", "legend")
        .selectAll("rect")
        .data(categories)
        .enter()
        
        // Set individual cell in legend (height and width)
        .append("rect")
        .attr("height", legendCellHeight)
        .attr("width", legendCellWidth)
        
        // Set individual cell in legend (placement in x-dimension)
        .attr("x", (category, index) => index * (legendCellWidth + legendCellGap))

        // Set individual cell in legend (colour)
        .style("fill", (category) => color(category))

        // Assign "class" attribute (value = "legend-item") to each individual cell
        .attr("class", "legend-item")
    
    // Legend category names configuration
    const categoryNamePadding = {
        top: 20,
        left: 8
    }

    // Set all category names in legend
    legend.selectAll("text")
        .data(categories)
        .enter()

        // Set individual category name in legend (placement in x- and y-dimension)
        .append("text")
        .attr("x", (category, index) => index * (legendCellWidth + legendCellGap) + legendCellWidth + categoryNamePadding.left + "px")
        .attr("y", categoryNamePadding.top + "px")
        
        // Set individual category name in legend (content)
        .text(category => category)

        // Assign "class" attribute (value = "legend-text") to each individual category name
        .attr("class", "legend-text")
});