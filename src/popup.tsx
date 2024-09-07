import "~/styles/main.css"
import { useState, useCallback, useRef } from "react"
import { Alert, AlertTitle, AlertDescription, Button, Input, Label } from "~ui"
import * as geolib from 'geolib';

// const regex = /^[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)(\s*[\-,| ]\s*)[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)\s*$/;


function IndexPopup() {
  const [coordinate, setCoordinate] = useState("")
  const [validation, setValidation] = useState<{ message: string; valid: boolean; }>({
    message: '',
    valid: true
  })

  const validateCoordinates = useCallback((input: string) => {
    if (input?.trim() !== "") {  // Use trim to ignore whitespace-only input
        const coordinateRegex = /^[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)$/;
        const separatorRegex = /\s*[\-,| ]\s*/;

        const parts = input.split(separatorRegex);
        const [firstCoordinate, secondCoordinate] = parts;

        if (!coordinateRegex.test(firstCoordinate)) {
            return {
                message: `The first coordinate "${firstCoordinate}" is not a valid coordinate type.`,
                valid: false
            };
        }

        if (parts.length !== 2) {
            return {
                message: `The coordinates are missing a valid separator: <code>comma (,) pipe (|) dash (-) spaces ( )</code>`,
                valid: false
            };
        }


        if (!coordinateRegex.test(secondCoordinate)) {
            return {
                message: `The second coordinate "${secondCoordinate}" is not a valid coordinate type.`,
                valid: false
            };
        }

        if (parts.length > 3) {
          return {
              message: `The elevation coordinates will be ignored`,
              valid: false
          };
      }

        return {
            message: `The input "${input}" is valid.`,
            valid: true
        };
    } else {
        return {
            message: `The input is empty.`,
            valid: true
        };
    }
}, []);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCoordinate(value);
    setValidation(validateCoordinates(value));
  };

  return (
    <div className="prose prose-slate p-5 min-w-[500]">
      <div className="grid w-full items-center gap-1.5">
        <Label htmlFor="coordinatesInput">Coordindates</Label>
        <Input id="coordinatesInput" onChange={handleChange} value={coordinate} />
        {!validation.valid && (
          <Alert>
            <AlertTitle>Heads up!</AlertTitle>
            <AlertDescription>
              <span dangerouslySetInnerHTML={{ __html: validation.message}}></span>
            </AlertDescription>
          </Alert>
        )}
        <Button className='w-full'>Submit</Button>
      </div>
    </div>
  )
}

export default IndexPopup
