import multer from "multer";

const parser = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

function uploadSingleFile(req, res, next) {
    parser.single("file")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            error.statusCode = 400;
        }

        next(error);
    });
}

export { uploadSingleFile };
export default uploadSingleFile;
