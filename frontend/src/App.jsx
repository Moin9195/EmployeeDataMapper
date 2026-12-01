import { useState } from "react";
import Upload from "./pages/Upload";
import Mapping from "./pages/Mapping";

function App() {
    const [uploadedData, setUploadedData] = useState(null);

    return (
        <div>
            {!uploadedData ? (
                <Upload onUploadSuccess={setUploadedData} />
            ) : (
                <Mapping
                    uploadedData={uploadedData}
                    onBack={() => setUploadedData(null)}
                />
            )}
        </div>
    );
}

export default App;